const { getDatabase } = require('../db/rxdb');

async function GetDashboardStats(call, callback) {
  try {
    const db = await getDatabase();
    const reports = await db.reports.find().exec();
    const all = reports.map(r => r.toJSON());

    const totals = all.reduce((acc, r) => ({
      total:  acc.total  + (r.total  || 0),
      high:   acc.high   + (r.high   || 0),
      medium: acc.medium + (r.medium || 0),
      low:    acc.low    + (r.low    || 0),
      bf:     acc.bf     + (r.brute_force || 0),
      susp:   acc.susp   + (r.suspicious  || 0),
      phish:  acc.phish  + (r.phishing    || 0),
      priv:   acc.priv   + (r.privilege   || 0)
    }), { total: 0, high: 0, medium: 0, low: 0, bf: 0, susp: 0, phish: 0, priv: 0 });

    callback(null, {
      total_threats:   totals.total,
      high_severity:   totals.high,
      medium_severity: totals.medium,
      low_severity:    totals.low,
      open_alerts:     totals.total,
      resolved_alerts: 0,
      by_type: [
        { type: 'brute_force',  count: totals.bf    },
        { type: 'suspicious_ip', count: totals.susp  },
        { type: 'phishing',     count: totals.phish },
        { type: 'privilege',    count: totals.priv  }
      ]
    });
  } catch (err) {
    callback({ code: 13, message: err.message });
  }
}

async function GetReport(call, callback) {
  try {
    const { period, date } = call.request;
    const db = await getDatabase();
    const id = `${period}_${date}`;
    const doc = await db.reports.findOne(id).exec();

    if (!doc) return callback(null, {
      id, period, date, total: 0,
      by_type: [], by_severity: []
    });

    const r = doc.toJSON();
    callback(null, {
      id: r.id, period: r.period, date: r.date, total: r.total,
      by_type: [
        { type: 'brute_force',   count: r.brute_force || 0 },
        { type: 'suspicious_ip', count: r.suspicious  || 0 },
        { type: 'phishing',      count: r.phishing    || 0 },
        { type: 'privilege',     count: r.privilege   || 0 }
      ],
      by_severity: [
        { severity: 'high',   count: r.high   || 0 },
        { severity: 'medium', count: r.medium || 0 },
        { severity: 'low',    count: r.low    || 0 }
      ]
    });
  } catch (err) {
    callback({ code: 13, message: err.message });
  }
}

async function GetTopThreats(call, callback) {
  try {
    const { limit } = call.request;
    const db = await getDatabase();
    const reports = await db.reports.find().exec();

    const ipTotals = {};
    reports.forEach(r => {
      const ips = JSON.parse(r.toJSON().top_ips || '{}');
      Object.entries(ips).forEach(([ip, count]) => {
        ipTotals[ip] = (ipTotals[ip] || 0) + count;
      });
    });

    const sorted = Object.entries(ipTotals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit || 10)
      .map(([ip, count]) => ({ ip, count, last_seen: new Date().toISOString() }));

    callback(null, { entries: sorted });
  } catch (err) {
    callback({ code: 13, message: err.message });
  }
}

async function GetTimeline(call, callback) {
  try {
    const { from, to } = call.request;
    const db = await getDatabase();
    const docs = await db.timeline.find().sort({ timestamp: 'asc' }).exec();

    let points = docs.map(d => d.toJSON());
    if (from) points = points.filter(p => p.timestamp >= from);
    if (to)   points = points.filter(p => p.timestamp <= to);

    callback(null, { points: points.map(p => ({ timestamp: p.timestamp, count: 1, type: p.type })) });
  } catch (err) {
    callback({ code: 13, message: err.message });
  }
}

module.exports = { GetDashboardStats, GetReport, GetTopThreats, GetTimeline };
