const express = require('express');
const router = express.Router();
const grpc = require('../grpc/clients');
const { authMiddleware } = require('../middleware/auth');

const SEVERITY_NUM = { low: 0, medium: 1, high: 2 };
const STATUS_NUM   = { open: 0, acknowledged: 1, resolved: 2 };

// GET /api/alerts
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { severity, status, limit } = req.query;
    const request = { limit: parseInt(limit) || 50, filter_by_status: false, filter_by_severity: false };

    if (status !== undefined) {
      request.filter_by_status = true;
      request.status = STATUS_NUM[status] ?? 0;
    }
    if (severity !== undefined) {
      request.filter_by_severity = true;
      request.severity = SEVERITY_NUM[severity] ?? 0;
    }

    const result = await grpc.alert.call('GetAlerts', request);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/alerts/stats
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const result = await grpc.alert.call('GetAlertStats', {});
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/alerts/:id
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const result = await grpc.alert.call('GetAlertById', { id: req.params.id });
    res.json(result);
  } catch (err) {
    res.status(err.code === 5 ? 404 : 500).json({ error: err.message });
  }
});

// PATCH /api/alerts/:id/status
router.patch('/:id/status', authMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    const statusNum = STATUS_NUM[status];
    if (statusNum === undefined) return res.status(400).json({ error: 'Invalid status' });
    const result = await grpc.alert.call('UpdateAlertStatus', { id: req.params.id, status: statusNum });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
