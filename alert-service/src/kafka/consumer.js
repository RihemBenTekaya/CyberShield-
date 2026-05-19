const { Kafka } = require('kafkajs');
const { v4: uuidv4 } = require('uuid');
const { getDatabase } = require('../db/rxdb');

const kafka = new Kafka({
  clientId: 'alert-service',
  brokers: [(process.env.KAFKA_BROKER || 'localhost:9092')],
  retry: { initialRetryTime: 3000, retries: 8 }
});

const consumer = kafka.consumer({ groupId: 'alert-creation-group' });
const producer = kafka.producer();

const SEVERITY_MAP = {
  brute_force: 'high',
  privilege:   'high',
  suspicious_ip: 'medium',
  phishing:    'medium',
  default:     'low'
};

const TITLE_MAP = {
  brute_force:  'Brute Force Attack Detected',
  privilege:    'Privilege Escalation Attempt',
  suspicious_ip: 'Suspicious IP Address',
  phishing:     'Phishing Attempt Detected'
};

async function startConsumer() {
  await consumer.connect();
  await producer.connect();
  console.log('[Kafka] Alert consumer connected, listening on threat.detected');

  await consumer.subscribe({ topics: ['threat.detected'], fromBeginning: false });

  await consumer.run({
    eachMessage: async ({ message }) => {
      try {
        const event = JSON.parse(message.value.toString());
        console.log(`[Alert] Processing threat: ${event.type}`);

        const db = await getDatabase();
        const severity = event.severity || SEVERITY_MAP[event.type] || SEVERITY_MAP.default;

        const alert = {
          id:          uuidv4(),
          incident_id: event.incidentId || uuidv4(),
          severity,
          type:        event.type,
          title:       TITLE_MAP[event.type] || 'Security Alert',
          message:     event.description || `Threat detected: ${event.type}`,
          status:      'open',
          created_at:  new Date().toISOString()
        };

        await db.alerts.insert(alert);
        console.log(`[Alert] Created alert ${alert.id}: ${alert.title} [${severity.toUpperCase()}]`);

        await producer.send({
          topic: 'alert.created',
          messages: [{
            key: severity,
            value: JSON.stringify({
              event:      'alert.created',
              alertId:    alert.id,
              incidentId: alert.incident_id,
              severity,
              type:       alert.type,
              title:      alert.title,
              timestamp:  alert.created_at
            })
          }]
        });

      } catch (err) {
        console.error('[Alert] Processing error:', err.message);
      }
    }
  });
}

module.exports = { startConsumer };
