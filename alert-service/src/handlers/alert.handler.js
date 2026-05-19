const { getDatabase } = require('../db/rxdb');

const SEVERITY_NUM = { low: 0, medium: 1, high: 2 };
const STATUS_NUM   = { open: 0, acknowledged: 1, resolved: 2 };
const SEVERITY_STR = ['low', 'medium', 'high'];
const STATUS_STR   = ['open', 'acknowledged', 'resolved'];

function mapAlert(doc) {
  const d = doc.toJSON ? doc.toJSON() : doc;
  return {
    id:          d.id,
    incident_id: d.incident_id,
    severity:    SEVERITY_NUM[d.severity] ?? 0,
    type:        d.type,
    title:       d.title,
    message:     d.message,
    status:      STATUS_NUM[d.status] ?? 0,
    created_at:  d.created_at
  };
}

async function GetAlerts(call, callback) {
  try {
    const { filter_by_status, filter_by_severity, status, severity, limit } = call.request;
    const db = await getDatabase();

    let query = db.alerts.find().sort({ created_at: 'desc' });

    const allDocs = await query.exec();
    let docs = allDocs.map(d => d.toJSON());

    if (filter_by_status)   docs = docs.filter(d => d.status   === STATUS_STR[status]   );
    if (filter_by_severity) docs = docs.filter(d => d.severity === SEVERITY_STR[severity]);

    const limited = docs.slice(0, limit || 50);
    callback(null, { alerts: limited.map(mapAlert), total: docs.length });
  } catch (err) {
    callback({ code: 13, message: err.message });
  }
}

async function GetAlertById(call, callback) {
  try {
    const db = await getDatabase();
    const doc = await db.alerts.findOne(call.request.id).exec();
    if (!doc) return callback({ code: 5, message: 'Alert not found' });
    callback(null, mapAlert(doc));
  } catch (err) {
    callback({ code: 13, message: err.message });
  }
}

async function UpdateAlertStatus(call, callback) {
  try {
    const { id, status } = call.request;
    const db = await getDatabase();
    const doc = await db.alerts.findOne(id).exec();
    if (!doc) return callback({ code: 5, message: 'Alert not found' });

    await doc.patch({ status: STATUS_STR[status] });
    const updated = await db.alerts.findOne(id).exec();
    callback(null, mapAlert(updated));
  } catch (err) {
    callback({ code: 13, message: err.message });
  }
}

async function GetAlertStats(call, callback) {
  try {
    const db = await getDatabase();
    const docs = await db.alerts.find().exec();
    const all = docs.map(d => d.toJSON());

    callback(null, {
      total:        all.length,
      open:         all.filter(d => d.status   === 'open').length,
      acknowledged: all.filter(d => d.status   === 'acknowledged').length,
      resolved:     all.filter(d => d.status   === 'resolved').length,
      high:         all.filter(d => d.severity === 'high').length,
      medium:       all.filter(d => d.severity === 'medium').length,
      low:          all.filter(d => d.severity === 'low').length
    });
  } catch (err) {
    callback({ code: 13, message: err.message });
  }
}

module.exports = { GetAlerts, GetAlertById, UpdateAlertStatus, GetAlertStats };
