const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db/database');
const { publishLoginFailed } = require('../kafka/producer');

const JWT_SECRET = process.env.JWT_SECRET || 'cybershield_secret_2025';

function Register(call, callback) {
  const { username, email, password } = call.request;

  if (!username || !email || !password) {
    return callback(null, { success: false, message: 'All fields are required', user_id: '' });
  }

  try {
    const existing = db.prepare('SELECT id FROM users WHERE username = ? OR email = ?').get(username, email);
    if (existing) {
      return callback(null, { success: false, message: 'Username or email already exists', user_id: '' });
    }

    const hash = bcrypt.hashSync(password, 10);
    const result = db.prepare(
      'INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)'
    ).run(username, email, hash, 'user');

    console.log(`[Auth] Registered user: ${username}`);
    callback(null, { success: true, message: 'User registered successfully', user_id: String(result.lastInsertRowid) });
  } catch (err) {
    console.error('[Auth] Register error:', err.message);
    callback(null, { success: false, message: 'Registration failed', user_id: '' });
  }
}

function Login(call, callback) {
  const { username, password, ip_address } = call.request;

  try {
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);

    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      // Record failed attempt
      db.prepare(
        'INSERT INTO login_attempts (user_id, username, ip_address, success) VALUES (?, ?, ?, 0)'
      ).run(user ? user.id : null, username, ip_address || 'unknown');

      // Count recent failures for Kafka event
      const recentFails = db.prepare(`
        SELECT COUNT(*) as count FROM login_attempts
        WHERE username = ? AND success = 0
        AND timestamp > datetime('now', '-5 minutes')
      `).get(username);

      publishLoginFailed({
        userId: user ? user.id : null,
        username,
        ipAddress: ip_address || 'unknown',
        attemptCount: recentFails.count
      });

      return callback(null, { success: false, token: '', role: '', message: 'Invalid credentials', user_id: '' });
    }

    // Record success
    db.prepare(
      'INSERT INTO login_attempts (user_id, username, ip_address, success) VALUES (?, ?, ?, 1)'
    ).run(user.id, username, ip_address || 'unknown');

    const token = jwt.sign(
      { userId: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    console.log(`[Auth] Login success: ${username} from ${ip_address}`);
    callback(null, { success: true, token, role: user.role, message: 'Login successful', user_id: String(user.id) });
  } catch (err) {
    console.error('[Auth] Login error:', err.message);
    callback(null, { success: false, token: '', role: '', message: 'Login failed', user_id: '' });
  }
}

function ValidateToken(call, callback) {
  const { token } = call.request;
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    callback(null, { valid: true, user_id: String(decoded.userId), role: decoded.role });
  } catch {
    callback(null, { valid: false, user_id: '', role: '' });
  }
}

function GetUser(call, callback) {
  const { user_id } = call.request;
  try {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(user_id);
    if (!user) return callback(null, { id: '', username: '', email: '', role: '', created_at: '' });
    callback(null, {
      id: String(user.id),
      username: user.username,
      email: user.email,
      role: user.role,
      created_at: user.created_at
    });
  } catch (err) {
    callback({ code: 13, message: err.message });
  }
}

function GetLoginAttempts(call, callback) {
  const { user_id, limit } = call.request;
  try {
    const rows = db.prepare(`
      SELECT ip_address, success, timestamp FROM login_attempts
      WHERE user_id = ?
      ORDER BY timestamp DESC
      LIMIT ?
    `).all(user_id, limit || 20);

    const total = db.prepare('SELECT COUNT(*) as c FROM login_attempts WHERE user_id = ?').get(user_id);

    callback(null, {
      attempts: rows.map(r => ({ ip_address: r.ip_address, success: !!r.success, timestamp: r.timestamp })),
      total: total.c
    });
  } catch (err) {
    callback({ code: 13, message: err.message });
  }
}

module.exports = { Register, Login, ValidateToken, GetUser, GetLoginAttempts };
