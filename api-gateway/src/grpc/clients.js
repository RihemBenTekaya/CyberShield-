const path = require('path');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

const PROTO_DIR = path.join(__dirname, '../../../proto');

function loadProto(filename) {
  return protoLoader.loadSync(path.join(PROTO_DIR, filename), {
    keepCase: true, longs: String, enums: String, defaults: true, oneofs: true
  });
}

function makeClient(proto, serviceName, url) {
  return new proto[serviceName](url, grpc.credentials.createInsecure(), {
    'grpc.keepalive_time_ms': 10000,
    'grpc.keepalive_timeout_ms': 5000
  });
}

const authProto    = grpc.loadPackageDefinition(loadProto('auth.proto')).auth;
const threatProto  = grpc.loadPackageDefinition(loadProto('threat.proto')).threat;
const alertProto   = grpc.loadPackageDefinition(loadProto('alert.proto')).alert;
const reportProto  = grpc.loadPackageDefinition(loadProto('report.proto')).report;

const AUTH_URL   = process.env.AUTH_SERVICE_URL   || 'localhost:50051';
const THREAT_URL = process.env.THREAT_SERVICE_URL || 'localhost:50052';
const ALERT_URL  = process.env.ALERT_SERVICE_URL  || 'localhost:50053';
const REPORT_URL = process.env.REPORT_SERVICE_URL || 'localhost:50054';

const authClient   = makeClient(authProto,   'AuthService',   AUTH_URL);
const threatClient = makeClient(threatProto, 'ThreatService', THREAT_URL);
const alertClient  = makeClient(alertProto,  'AlertService',  ALERT_URL);
const reportClient = makeClient(reportProto, 'ReportService', REPORT_URL);

// Promisify gRPC calls
function call(client, method, request = {}) {
  return new Promise((resolve, reject) => {
    client[method](request, (err, response) => {
      if (err) reject(err);
      else resolve(response);
    });
  });
}

module.exports = {
  auth:   { call: (m, r) => call(authClient,   m, r) },
  threat: { call: (m, r) => call(threatClient, m, r) },
  alert:  { call: (m, r) => call(alertClient,  m, r) },
  report: { call: (m, r) => call(reportClient, m, r) }
};
