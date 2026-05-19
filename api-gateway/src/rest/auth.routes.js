const express = require('express');
const router = express.Router();
const grpc = require('../grpc/clients');
const { authMiddleware } = require('../middleware/auth');

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    const result = await grpc.auth.call('Register', { username, email, password });
    res.status(result.success ? 201 : 400).json(result);
  } catch (err) {
    res.status(503).json({ error: 'Auth service unavailable', detail: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
    const result = await grpc.auth.call('Login', { username, password, ip_address: ip });
    res.status(result.success ? 200 : 401).json(result);
  } catch (err) {
    res.status(503).json({ error: 'Auth service unavailable', detail: err.message });
  }
});

// GET /api/auth/me
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await grpc.auth.call('GetUser', { user_id: String(req.user.userId) });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/attempts/:userId
router.get('/attempts/:userId', authMiddleware, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const result = await grpc.auth.call('GetLoginAttempts', { user_id: req.params.userId, limit });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
