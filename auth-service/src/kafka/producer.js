const { Kafka } = require('kafkajs');

const kafka = new Kafka({
  clientId: 'auth-service',
  brokers: [(process.env.KAFKA_BROKER || 'localhost:9092')],
  retry: { initialRetryTime: 3000, retries: 5 }
});

const producer = kafka.producer();
let connected = false;

async function connect() {
  try {
    await producer.connect();
    connected = true;
    console.log('[Kafka] Auth producer connected');
  } catch (err) {
    console.error('[Kafka] Auth producer connection failed:', err.message);
  }
}

async function publishLoginFailed({ userId, username, ipAddress, attemptCount }) {
  if (!connected) return;
  const message = {
    event: 'login.failed',
    userId: String(userId || 'unknown'),
    username,
    ipAddress,
    attemptCount,
    timestamp: new Date().toISOString()
  };
  try {
    await producer.send({
      topic: 'login.failed',
      messages: [{ key: username, value: JSON.stringify(message) }]
    });
    console.log(`[Kafka] Published login.failed for ${username} from ${ipAddress}`);
  } catch (err) {
    console.error('[Kafka] Publish error:', err.message);
  }
}

module.exports = { connect, publishLoginFailed };
