const path = require('path');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const { startConsumer } = require('./kafka/consumer');
const handlers = require('./handlers/alert.handler');

const PROTO_PATH = path.join(__dirname, '../../proto/alert.proto');

const packageDef = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true, longs: String, enums: String, defaults: true, oneofs: true
});
const proto = grpc.loadPackageDefinition(packageDef).alert;

async function main() {
  await startConsumer();

  const server = new grpc.Server();
  server.addService(proto.AlertService.service, {
    GetAlerts:         handlers.GetAlerts,
    GetAlertById:      handlers.GetAlertById,
    UpdateAlertStatus: handlers.UpdateAlertStatus,
    GetAlertStats:     handlers.GetAlertStats
  });

  const port = process.env.GRPC_PORT || 50053;
  server.bindAsync(`0.0.0.0:${port}`, grpc.ServerCredentials.createInsecure(), (err, p) => {
    if (err) { console.error('[gRPC] Bind error:', err); process.exit(1); }
    console.log(`[Alert Service] gRPC server running on port ${p}`);
  });
}

main().catch(console.error);
