const db = require('../db/database');

function GetIncidents(call, callback) {
  const { type, from, to, limit } = call.request;
  try {
    let query = 'SELECT * FROM incidents WHERE 1=1';
    const params = [];

    if (type) { query += ' AND type = ?'; params.push(type); }
    if (from) { query += ' AND detected_at >= ?'; params.push(from); }
    if (to)   { query += ' AND detected_at <= ?'; params.push(to); }

    query += ' ORDER BY detected_at DESC LIMIT ?';
    params.push(limit || 50);

    const rows = db.prepare(query).all(...params);
    const total = db.prepare('SELECT COUNT(*) as c FROM incidents').get();

    callback(null, {
      incidents: rows.map(mapIncident),
      total: total.c
    });
  } catch (err) {
    callback({ code: 13, message: err.message });
  }
}

function GetIncidentById(call, callback) {
  const { id } = call.request;
  try {
    const row = db.prepare('SELECT * FROM incidents WHERE id = ?').get(id);
    if (!row) return callback({ code: 5, message: 'Incident not found' });
    callback(null, mapIncident(row));
  } catch (err) {
    callback({ code: 13, message: err.message });
  }
}

function GetStats(call, callback) {
  try {
    const total = db.prepare('SELECT COUNT(*) as c FROM incidents').get();
    const byType = db.prepare(`
      SELECT type, COUNT(*) as c FROM incidents GROUP BY type
    `).all();

    const counts = { brute_force: 0, suspicious: 0, phishing: 0, privilege: 0 };
    byType.forEach(r => {
      if (r.type === 'brute_force')  counts.brute_force = r.c;
      if (r.type === 'suspicious_ip') counts.suspicious = r.c;
      if (r.type === 'phishing')     counts.phishing = r.c;
      if (r.type === 'privilege')    counts.privilege = r.c;
    });

    callback(null, { total: total.c, ...counts });
  } catch (err) {
    callback({ code: 13, message: err.message });
  }
}

function mapIncident(row) {
  return {
    id:          row.id,
    type:        row.type,
    source_ip:   row.source_ip || '',
    user_id:     row.user_id || '',
    description: row.description || '',
    raw_event:   row.raw_event || '',
    detected_at: row.detected_at || ''
  };
}

module.exports = { GetIncidents, GetIncidentById, GetStats };
