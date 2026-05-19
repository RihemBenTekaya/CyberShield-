const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { createGraphQL } = require('./graphql/schema');
const authRoutes   = require('./rest/auth.routes');
const threatRoutes = require('./rest/threat.routes');
const alertRoutes  = require('./rest/alert.routes');
const reportRoutes = require('./rest/report.routes');

const app = express();

app.use(cors());
app.use(bodyParser.json());

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok', service: 'api-gateway', timestamp: new Date().toISOString() }));

// REST routes
app.use('/api/auth',    authRoutes);
app.use('/api/threats', threatRoutes);
app.use('/api/alerts',  alertRoutes);
app.use('/api/reports', reportRoutes);

// Global error handler
app.use((err, req, res, next) => {
  console.error('[Gateway Error]', err.message);
  res.status(500).json({ error: 'Internal gateway error' });
});

async function start() {
  await createGraphQL(app);

  const PORT = process.env.PORT || 4000;
  app.listen(PORT, () => {
    console.log(`[API Gateway] Running on http://localhost:${PORT}`);
    console.log(`[API Gateway] GraphQL at http://localhost:${PORT}/graphql`);
    console.log(`[API Gateway] REST at http://localhost:${PORT}/api/*`);
  });
}

start().catch(err => {
  console.error('[Gateway] Startup failed:', err);
  process.exit(1);
});
