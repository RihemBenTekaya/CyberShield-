const path = require('path');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const kafkaProducer = require('./kafka/producer');
const handlers = require('./handlers/auth.handler');

const PROTO_PATH = path.join(__dirname, '../../proto/auth.proto');

const packageDef = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true
});
const proto = grpc.loadPackageDefinition(packageDef).auth;

async function main() {
  await kafkaProducer.connect();

  const server = new grpc.Server();
  server.addService(proto.AuthService.service, {
    Register:         handlers.Register,
    Login:            handlers.Login,
    ValidateToken:    handlers.ValidateToken,
    GetUser:          handlers.GetUser,
    GetLoginAttempts: handlers.GetLoginAttempts
  });

  const port = process.env.GRPC_PORT || 50051;
  server.bindAsync(
    `0.0.0.0:${port}`,
    grpc.ServerCredentials.createInsecure(),
    (err, boundPort) => {
      if (err) { console.error('[gRPC] Bind error:', err); process.exit(1); }
      console.log(`[Auth Service] gRPC server running on port ${boundPort}`);
    }
  );
}

main().catch(console.error);
