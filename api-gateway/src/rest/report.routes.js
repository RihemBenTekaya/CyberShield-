const express = require('express');
const router = express.Router();
const grpc = require('../grpc/clients');
const { authMiddleware } = require('../middleware/auth');

// GET /api/reports/stats
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const result = await grpc.report.call('GetDashboardStats', { period: req.query.period || 'all' });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/reports/top-threats
router.get('/top-threats', authMiddleware, async (req, res) => {
  try {
    const result = await grpc.report.call('GetTopThreats', { limit: parseInt(req.query.limit) || 10 });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/reports/timeline
router.get('/timeline', authMiddleware, async (req, res) => {
  try {
    const result = await grpc.report.call('GetTimeline', { from: req.query.from || '', to: req.query.to || '' });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/reports/:period/:date
router.get('/:period/:date', authMiddleware, async (req, res) => {
  try {
    const result = await grpc.report.call('GetReport', { period: req.params.period, date: req.params.date });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
