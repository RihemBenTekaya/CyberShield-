const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@apollo/server/express4');
const grpc = require('../grpc/clients');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'cybershield_secret_2025';

const SEVERITY_NUM = { LOW: 0, MEDIUM: 1, HIGH: 2 };
const STATUS_NUM   = { OPEN: 0, ACKNOWLEDGED: 1, RESOLVED: 2 };
const SEVERITY_STR = ['LOW', 'MEDIUM', 'HIGH'];
const STATUS_STR   = ['OPEN', 'ACKNOWLEDGED', 'RESOLVED'];

const typeDefs = `#graphql
  type Query {
    dashboardStats(period: String): DashboardStats!
    incidents(type: ThreatType, from: String, to: String, limit: Int): IncidentResult!
    incident(id: ID!): Incident
    alerts(severity: Severity, status: AlertStatus, limit: Int): AlertResult!
    alert(id: ID!): Alert
    alertStats: AlertStats!
    report(period: ReportPeriod!, date: String!): Report!
    topThreats(limit: Int): [ThreatEntry!]!
    timeline(from: String, to: String): [TimelinePoint!]!
  }

  type Mutation {
    updateAlertStatus(id: ID!, status: AlertStatus!): Alert!
  }

  type DashboardStats {
    totalThreats:   Int!
    highSeverity:   Int!
    mediumSeverity: Int!
    lowSeverity:    Int!
    openAlerts:     Int!
    resolvedAlerts: Int!
    byType:         [TypeCount!]!
  }

  type Incident {
    id:          ID!
    type:        String!
    sourceIp:    String
    userId:      String
    description: String
    detectedAt:  String!
  }
  type IncidentResult { incidents: [Incident!]! total: Int! }

  type Alert {
    id:         ID!
    incidentId: String!
    severity:   Severity!
    type:       String!
    title:      String!
    message:    String!
    status:     AlertStatus!
    createdAt:  String!
  }
  type AlertResult  { alerts: [Alert!]! total: Int! }
  type AlertStats   { total: Int! open: Int! acknowledged: Int! resolved: Int! high: Int! medium: Int! low: Int! }

  type Report {
    id:         String!
    period:     String!
    date:       String!
    total:      Int!
    byType:     [TypeCount!]!
    bySeverity: [SeverityCount!]!
  }

  type TypeCount     { type: String! count: Int! }
  type SeverityCount { severity: String! count: Int! }
  type ThreatEntry   { ip: String! count: Int! lastSeen: String }
  type TimelinePoint { timestamp: String! count: Int! type: String! }

  enum ThreatType   { brute_force suspicious_ip phishing privilege }
  enum Severity     { LOW MEDIUM HIGH }
  enum AlertStatus  { OPEN ACKNOWLEDGED RESOLVED }
  enum ReportPeriod { daily weekly }
`;

const resolvers = {
  Query: {
    dashboardStats: async (_, { period }) => {
      const r = await grpc.report.call('GetDashboardStats', { period: period || 'all' });
      return {
        totalThreats:   r.total_threats,
        highSeverity:   r.high_severity,
        mediumSeverity: r.medium_severity,
        lowSeverity:    r.low_severity,
        openAlerts:     r.open_alerts,
        resolvedAlerts: r.resolved_alerts,
        byType:         r.by_type
      };
    },

    incidents: async (_, { type, from, to, limit }) => {
      const r = await grpc.threat.call('GetIncidents', {
        type: type || '', from: from || '', to: to || '', limit: limit || 50
      });
      return {
        incidents: r.incidents.map(i => ({
          id: i.id, type: i.type, sourceIp: i.source_ip, userId: i.user_id,
          description: i.description, detectedAt: i.detected_at
        })),
        total: r.total
      };
    },

    incident: async (_, { id }) => {
      const i = await grpc.threat.call('GetIncidentById', { id });
      return { id: i.id, type: i.type, sourceIp: i.source_ip, userId: i.user_id,
               description: i.description, detectedAt: i.detected_at };
    },

    alerts: async (_, { severity, status, limit }) => {
      const request = { limit: limit || 50, filter_by_status: false, filter_by_severity: false };
      if (status    !== undefined) { request.filter_by_status   = true; request.status   = STATUS_NUM[status];   }
      if (severity  !== undefined) { request.filter_by_severity = true; request.severity = SEVERITY_NUM[severity]; }
      const r = await grpc.alert.call('GetAlerts', request);
      return {
        alerts: r.alerts.map(a => ({
          id: a.id, incidentId: a.incident_id, severity: SEVERITY_STR[a.severity],
          type: a.type, title: a.title, message: a.message,
          status: STATUS_STR[a.status], createdAt: a.created_at
        })),
        total: r.total
      };
    },

    alert: async (_, { id }) => {
      const a = await grpc.alert.call('GetAlertById', { id });
      return { id: a.id, incidentId: a.incident_id, severity: SEVERITY_STR[a.severity],
               type: a.type, title: a.title, message: a.message,
               status: STATUS_STR[a.status], createdAt: a.created_at };
    },

    alertStats: async () => grpc.alert.call('GetAlertStats', {}),

    report: async (_, { period, date }) => {
      const r = await grpc.report.call('GetReport', { period, date });
      return { id: r.id, period: r.period, date: r.date, total: r.total,
               byType: r.by_type, bySeverity: r.by_severity };
    },

    topThreats: async (_, { limit }) => {
      const r = await grpc.report.call('GetTopThreats', { limit: limit || 10 });
      return r.entries.map(e => ({ ip: e.ip, count: e.count, lastSeen: e.last_seen }));
    },

    timeline: async (_, { from, to }) => {
      const r = await grpc.report.call('GetTimeline', { from: from || '', to: to || '' });
      return r.points;
    }
  },

  Mutation: {
    updateAlertStatus: async (_, { id, status }) => {
      const a = await grpc.alert.call('UpdateAlertStatus', { id, status: STATUS_NUM[status] });
      return { id: a.id, incidentId: a.incident_id, severity: SEVERITY_STR[a.severity],
               type: a.type, title: a.title, message: a.message,
               status: STATUS_STR[a.status], createdAt: a.created_at };
    }
  }
};

async function createGraphQL(app) {
  const server = new ApolloServer({ typeDefs, resolvers });
  await server.start();

  app.use('/graphql', expressMiddleware(server, {
    context: async ({ req }) => {
      const token = (req.headers.authorization || '').replace('Bearer ', '');
      try {
        const user = jwt.verify(token, JWT_SECRET);
        return { user };
      } catch {
        return { user: null };
      }
    }
  }));
}

module.exports = { createGraphQL };
