const express = require('express');
const router = express.Router();
const grpc = require('../grpc/clients');
const { authMiddleware } = require('../middleware/auth');

// GET /api/threats
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { type, from, to, limit } = req.query;
    const result = await grpc.threat.call('GetIncidents', {
      type: type || '',
      from: from || '',
      to:   to   || '',
      limit: parseInt(limit) || 50
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/threats/stats
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const result = await grpc.threat.call('GetStats', { period: req.query.period || 'all' });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/threats/:id
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const result = await grpc.threat.call('GetIncidentById', { id: req.params.id });
    res.json(result);
  } catch (err) {
    res.status(err.code === 5 ? 404 : 500).json({ error: err.message });
  }
});

module.exports = router;
