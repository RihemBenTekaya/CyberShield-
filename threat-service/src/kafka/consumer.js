const { Kafka } = require('kafkajs');
const { v4: uuidv4 } = require('uuid');
const db = require('../db/database');
const detector = require('../rules/detector');

const kafka = new Kafka({
  clientId: 'threat-service',
  brokers: [(process.env.KAFKA_BROKER || 'localhost:9092')],
  retry: { initialRetryTime: 3000, retries: 8 }
});

const consumer = kafka.consumer({ groupId: 'threat-detection-group' });
const producer = kafka.producer();

async function publishThreatDetected(incident) {
  await producer.send({
    topic: 'threat.detected',
    messages: [{
      key: incident.type,
      value: JSON.stringify({
        event: 'threat.detected',
        incidentId: incident.id,
        type: incident.type,
        sourceIp: incident.source_ip,
        userId: incident.user_id,
        description: incident.description,
        severity: incident.severity,
        timestamp: incident.detected_at
      })
    }]
  });
  console.log(`[Kafka] Published threat.detected: ${incident.type} (${incident.id})`);
}

function saveIncident({ id, type, sourceIp, userId, description, rawEvent }) {
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO incidents (id, type, source_ip, user_id, description, raw_event)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  stmt.run(id, type, sourceIp, userId, description, JSON.stringify(rawEvent));
  return db.prepare('SELECT * FROM incidents WHERE id = ?').get(id);
}

async function startConsumer() {
  await consumer.connect();
  await producer.connect();
  console.log('[Kafka] Threat consumer connected, listening on login.failed');

  await consumer.subscribe({ topics: ['login.failed'], fromBeginning: false });

  await consumer.run({
    eachMessage: async ({ message }) => {
      try {
        const event = JSON.parse(message.value.toString());
        console.log(`[Threat] Processing event: ${event.event} from ${event.ipAddress}`);

        const threat = detector.analyze(event);
        if (!threat) return;

        const id = uuidv4();
        const incident = saveIncident({
          id,
          type: threat.type,
          sourceIp: event.ipAddress,
          userId: event.userId,
          description: threat.description,
          rawEvent: event
        });

        incident.severity = threat.severity;
        await publishThreatDetected(incident);

      } catch (err) {
        console.error('[Threat] Error processing message:', err.message);
      }
    }
  });
}

module.exports = { startConsumer };
