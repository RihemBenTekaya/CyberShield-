#!/usr/bin/env node
/**
 * CyberShield – Attack Simulator CLI
 * Usage: node scripts/simulate.js [scenario]
 * Scenarios: brute_force | suspicious_ip | multi_wave | all
 */

const BASE = process.env.API_URL || 'http://localhost:4000';

async function post(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  return res.json();
}

async function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function log(msg, color = '\x1b[0m') { console.log(`${color}${msg}\x1b[0m`); }
const GREEN  = '\x1b[32m';
const RED    = '\x1b[31m';
const YELLOW = '\x1b[33m';
const BLUE   = '\x1b[34m';
const CYAN   = '\x1b[36m';
const DIM    = '\x1b[2m';

async function tryLogin(username, password, ip, index, total) {
  log(`  [${index}/${total}] Login attempt: ${username}@${ip} pwd="${password}"`, DIM);
  try {
    const r = await post('/api/auth/login', { username, password });
    if (r.success) {
      log(`         ✓ Success — token issued`, GREEN);
    } else {
      log(`         ✗ Failed — ${r.message}`, RED);
    }
    return r;
  } catch (e) {
    log(`         ✗ Network error: ${e.message}`, RED);
  }
}

// ─── SCENARIOS ─────────────────────────────────────────────────────────────

async function bruteForceSingle() {
  log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', BLUE);
  log('  SCENARIO: Brute Force Attack', YELLOW);
  log('  → 6 rapid failed logins from 10.10.10.99', DIM);
  log('  → Expected result: brute_force incident + HIGH alert', DIM);
  log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n', BLUE);

  const attempts = ['password1','123456','admin123','letmein','qwerty','pass@123'];
  for (let i = 0; i < attempts.length; i++) {
    await tryLogin('admin', attempts[i], '10.10.10.99', i + 1, attempts.length);
    await sleep(200);
  }
  log('\n  ✅ Brute force scenario complete.', GREEN);
  log('     Check /api/threats and /api/alerts in ~3 seconds\n', DIM);
}

async function suspiciousIP() {
  log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', BLUE);
  log('  SCENARIO: Suspicious IP Login', YELLOW);
  log('  → 3 failed logins from unknown IP 203.0.113.42', DIM);
  log('  → Expected result: suspicious_ip incident + MEDIUM alert', DIM);
  log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n', BLUE);

  for (let i = 1; i <= 3; i++) {
    await tryLogin('john_doe', `wrong${i}`, '203.0.113.42', i, 3);
    await sleep(400);
  }
  log('\n  ✅ Suspicious IP scenario complete.\n', GREEN);
}

async function multiWave() {
  log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', BLUE);
  log('  SCENARIO: Multi-Wave Coordinated Attack', YELLOW);
  log('  → Wave 1: 5 attacks from 185.220.101.1 (Tor exit node)', DIM);
  log('  → Wave 2: 5 attacks from 91.108.4.11 (known bad actor)', DIM);
  log('  → Expected result: 2x brute_force incidents + 2x HIGH alerts', DIM);
  log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n', BLUE);

  log('  [Wave 1] From 185.220.101.1:', CYAN);
  for (let i = 1; i <= 5; i++) {
    await tryLogin('root', `hack${i}`, '185.220.101.1', i, 5);
    await sleep(150);
  }

  log('\n  [Wave 2] From 91.108.4.11:', CYAN);
  for (let i = 1; i <= 5; i++) {
    await tryLogin('admin', `pwn${i}`, '91.108.4.11', i, 5);
    await sleep(150);
  }
  log('\n  ✅ Multi-wave scenario complete.\n', GREEN);
}

async function checkResults() {
  log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', BLUE);
  log('  CHECKING RESULTS via GraphQL Dashboard Query', YELLOW);
  log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n', BLUE);

  // Need a token first
  const login = await post('/api/auth/login', { username: 'admin', password: 'Admin@123' });
  if (!login.success) { log('  Cannot check results — admin login failed', RED); return; }

  const res = await fetch(`${BASE}/graphql`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${login.token}` },
    body: JSON.stringify({
      query: `query {
        dashboardStats { totalThreats highSeverity mediumSeverity lowSeverity openAlerts byType { type count } }
        alerts(limit: 5) { alerts { title severity status } }
      }`
    })
  });
  const data = await res.json();
  const stats = data?.data?.dashboardStats;
  const alerts = data?.data?.alerts?.alerts || [];

  if (stats) {
    log(`  📊 Dashboard Stats:`, CYAN);
    log(`     Total Threats : ${stats.totalThreats}`, GREEN);
    log(`     HIGH Severity : ${stats.highSeverity}`, RED);
    log(`     MEDIUM Severity: ${stats.mediumSeverity}`, YELLOW);
    log(`     Open Alerts   : ${stats.openAlerts}`, YELLOW);
    if (stats.byType?.length) {
      log(`\n  📋 By Type:`, CYAN);
      stats.byType.filter(t => t.count > 0).forEach(t => {
        log(`     ${t.type.padEnd(18)} : ${t.count}`, DIM);
      });
    }
    if (alerts.length) {
      log(`\n  🔔 Latest Alerts:`, CYAN);
      alerts.forEach(a => log(`     [${a.severity}] ${a.title} — ${a.status}`, a.severity === 'HIGH' ? RED : YELLOW));
    }
  }
}

// ─── MAIN ──────────────────────────────────────────────────────────────────

async function main() {
  const scenario = process.argv[2] || 'all';

  log('\n🛡️  CyberShield — Attack Simulator CLI', BLUE);
  log(`   API: ${BASE}`, DIM);
  log(`   Scenario: ${scenario}\n`, DIM);

  try {
    if (scenario === 'brute_force' || scenario === 'all') await bruteForceSingle();
    if (scenario === 'suspicious_ip' || scenario === 'all') await suspiciousIP();
    if (scenario === 'multi_wave' || scenario === 'all') await multiWave();

    if (scenario === 'all' || scenario === 'check') {
      log('\n  Waiting 4 seconds for Kafka pipeline to process...', DIM);
      await sleep(4000);
      await checkResults();
    }
  } catch (err) {
    log(`\n  ✗ Error: ${err.message}`, RED);
    log('  Make sure all services are running: npm run start:all\n', DIM);
    process.exit(1);
  }

  log('\n🏁 Simulation complete!\n', GREEN);
}

main();
