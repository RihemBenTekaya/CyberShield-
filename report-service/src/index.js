const path = require('path');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const { startConsumer } = require('./kafka/consumer');
const handlers = require('./handlers/report.handler');

const PROTO_PATH = path.join(__dirname, '../../proto/report.proto');

const packageDef = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true, longs: String, enums: String, defaults: true, oneofs: true
});
const proto = grpc.loadPackageDefinition(packageDef).report;

async function main() {
  await startConsumer();

  const server = new grpc.Server();
  server.addService(proto.ReportService.service, {
    GetDashboardStats: handlers.GetDashboardStats,
    GetReport:         handlers.GetReport,
    GetTopThreats:     handlers.GetTopThreats,
    GetTimeline:       handlers.GetTimeline
  });

  const port = process.env.GRPC_PORT || 50054;
  server.bindAsync(`0.0.0.0:${port}`, grpc.ServerCredentials.createInsecure(), (err, p) => {
    if (err) { console.error('[gRPC] Bind error:', err); process.exit(1); }
    console.log(`[Report Service] gRPC server running on port ${p}`);
  });
}

main().catch(console.error);
