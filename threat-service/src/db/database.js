const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DATA_DIR = path.join(__dirname, '../../data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(path.join(DATA_DIR, 'threat.db'));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS incidents (
    id          TEXT PRIMARY KEY,
    type        TEXT NOT NULL,
    source_ip   TEXT,
    user_id     TEXT,
    description TEXT,
    raw_event   TEXT,
    detected_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_incidents_type ON incidents(type);
  CREATE INDEX IF NOT EXISTS idx_incidents_ip   ON incidents(source_ip);
  CREATE INDEX IF NOT EXISTS idx_incidents_time ON incidents(detected_at);

  CREATE TABLE IF NOT EXISTS ip_whitelist (
    ip TEXT PRIMARY KEY,
    added_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Seed trusted IPs
const trusted = ['127.0.0.1', '::1', '192.168.1.1'];
const insertIp = db.prepare('INSERT OR IGNORE INTO ip_whitelist (ip) VALUES (?)');
trusted.forEach(ip => insertIp.run(ip));

module.exports = db;
