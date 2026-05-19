const { Kafka } = require('kafkajs');
const { v4: uuidv4 } = require('uuid');
const { getDatabase } = require('../db/rxdb');

const kafka = new Kafka({
  clientId: 'report-service',
  brokers: [(process.env.KAFKA_BROKER || 'localhost:9092')],
  retry: { initialRetryTime: 3000, retries: 8 }
});

const consumer = kafka.consumer({ groupId: 'report-aggregation-group' });

function getTodayKey()  { return new Date().toISOString().slice(0, 10); }
function getWeekKey()   {
  const d = new Date();
  const start = new Date(d.setDate(d.getDate() - d.getDay()));
  return `week_${start.toISOString().slice(0, 10)}`;
}

async function upsertReport(db, id, period, date, event) {
  const existing = await db.reports.findOne(id).exec();
  const typeField = event.type === 'suspicious_ip' ? 'suspicious' : event.type;

  if (existing) {
    const data = existing.toJSON();
    const topIps = JSON.parse(data.top_ips || '{}');
    if (event.sourceIp) topIps[event.sourceIp] = (topIps[event.sourceIp] || 0) + 1;

    await existing.patch({
      total:       data.total + 1,
      [typeField]: (data[typeField] || 0) + 1,
      [event.severity]: (data[event.severity] || 0) + 1,
      top_ips:     JSON.stringify(topIps),
      updated_at:  new Date().toISOString()
    });
  } else {
    const topIps = {};
    if (event.sourceIp) topIps[event.sourceIp] = 1;

    await db.reports.insert({
      id, period, date,
      total:       1,
      brute_force: typeField === 'brute_force' ? 1 : 0,
      suspicious:  typeField === 'suspicious'  ? 1 : 0,
      phishing:    typeField === 'phishing'    ? 1 : 0,
      privilege:   typeField === 'privilege'   ? 1 : 0,
      high:        event.severity === 'high'   ? 1 : 0,
      medium:      event.severity === 'medium' ? 1 : 0,
      low:         event.severity === 'low'    ? 1 : 0,
      top_ips:     JSON.stringify(topIps),
      updated_at:  new Date().toISOString()
    });
  }
}

async function startConsumer() {
  await consumer.connect();
  console.log('[Kafka] Report consumer connected, listening on alert.created');

  await consumer.subscribe({ topics: ['alert.created'], fromBeginning: false });

  await consumer.run({
    eachMessage: async ({ message }) => {
      try {
        const event = JSON.parse(message.value.toString());
        console.log(`[Report] Aggregating alert: ${event.type} [${event.severity}]`);

        const db = await getDatabase();
        const today = getTodayKey();
        const week  = getWeekKey();

        await upsertReport(db, `daily_${today}`, 'daily', today, event);
        await upsertReport(db, `weekly_${week}`, 'weekly', week,  event);

        // Add to timeline
        await db.timeline.insert({
          id:        uuidv4(),
          timestamp: event.timestamp || new Date().toISOString(),
          type:      event.type,
          severity:  event.severity
        });

      } catch (err) {
        console.error('[Report] Aggregation error:', err.message);
      }
    }
  });
}

module.exports = { startConsumer };
