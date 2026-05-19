const db = require('../db/database');

// In-memory sliding window for brute force detection
const failureWindows = new Map(); // key: username|ip -> [{timestamp}]

const PHISHING_KEYWORDS = [
  'verify your account', 'click here to reset', 'your account has been suspended',
  'confirm your identity', 'unusual activity detected', 'update your password now',
  'login from new device', 'security alert', 'validate your credentials'
];

/**
 * Analyzes a login.failed Kafka event and returns a threat (or null)
 */
function analyze(event) {
  const { userId, username, ipAddress, attemptCount, timestamp } = event;
  const now = new Date(timestamp || Date.now());

  // --- RULE 1: Brute Force ---
  // 5+ failed logins within 60 seconds from same IP
  const windowKey = `${username}|${ipAddress}`;
  if (!failureWindows.has(windowKey)) failureWindows.set(windowKey, []);

  const window = failureWindows.get(windowKey);
  window.push(now);

  // Keep only last 60 seconds
  const cutoff = new Date(now.getTime() - 60 * 1000);
  const recent = window.filter(t => t > cutoff);
  failureWindows.set(windowKey, recent);

  if (recent.length >= 5) {
    failureWindows.delete(windowKey); // reset after detection
    return {
      type: 'brute_force',
      description: `${recent.length} failed login attempts in 60 seconds from ${ipAddress}`,
      severity: 'high'
    };
  }

  // --- RULE 2: Suspicious IP ---
  // IP not seen in any successful login ever
  const knownIp = db.prepare(`
    SELECT COUNT(*) as c FROM incidents
    WHERE source_ip = ? AND type != 'suspicious_ip'
  `).get(ipAddress);

  const isWhitelisted = db.prepare('SELECT ip FROM ip_whitelist WHERE ip = ?').get(ipAddress);

  if (!isWhitelisted && knownIp.c === 0 && attemptCount >= 2) {
    return {
      type: 'suspicious_ip',
      description: `Login attempt from unknown IP address: ${ipAddress}`,
      severity: 'medium'
    };
  }

  // --- RULE 3: Rapid sequential failures (3 in 10 seconds) ---
  const veryRecent = recent.filter(t => t > new Date(now.getTime() - 10 * 1000));
  if (veryRecent.length >= 3) {
    return {
      type: 'brute_force',
      description: `Rapid fire: ${veryRecent.length} failed logins in 10 seconds from ${ipAddress}`,
      severity: 'high'
    };
  }

  return null;
}

/**
 * Checks a payload for phishing keywords
 */
function analyzePayload(payload) {
  if (!payload) return null;
  const lower = payload.toLowerCase();
  const found = PHISHING_KEYWORDS.find(kw => lower.includes(kw));
  if (found) {
    return {
      type: 'phishing',
      description: `Phishing keyword detected in payload: "${found}"`,
      severity: 'medium'
    };
  }
  return null;
}

/**
 * Checks for privilege escalation (admin path accessed by non-admin)
 */
function analyzePrivilege({ path, role }) {
  if (!path || !role) return null;
  const adminPaths = ['/admin', '/api/admin', '/dashboard/admin', '/users/all'];
  const isAdminPath = adminPaths.some(p => path.startsWith(p));
  if (isAdminPath && role !== 'admin') {
    return {
      type: 'privilege',
      description: `Unauthorized access to admin path "${path}" by role "${role}"`,
      severity: 'high'
    };
  }
  return null;
}

module.exports = { analyze, analyzePayload, analyzePrivilege };
