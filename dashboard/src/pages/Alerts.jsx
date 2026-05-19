import React, { useEffect, useState } from 'react';
import { api } from '../services/api';

const SEVERITY_OPTIONS = ['all', 'high', 'medium', 'low'];
const STATUS_OPTIONS = ['all', 'open', 'acknowledged', 'resolved'];

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState({});
  const [severity, setSeverity] = useState('all');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (severity !== 'all') params.severity = severity;
      if (status !== 'all') params.status = status;
      const [res, s] = await Promise.all([api.getAlerts(params), api.getAlertStats()]);
      setAlerts(res.alerts || []);
      setTotal(res.total || 0);
      setStats(s);
    } catch (err) { console.error(err.message); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [severity, status]);

  const updateStatus = async (id, newStatus) => {
    setUpdating(id);
    try {
      await api.updateAlert(id, newStatus);
      await load();
    } catch (err) { alert(err.message); }
    setUpdating(null);
  };

  const SEVERITY_NUM = { 0: 'low', 1: 'medium', 2: 'high' };
  const STATUS_NUM = { 0: 'open', 1: 'acknowledged', 2: 'resolved' };

  return (
    <div>
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 600 }}>Alerts</h1>
          <p style={{ color: '#64748b', fontSize: 13, marginTop: 2 }}>{total} total alerts</p>
        </div>
        <button className="btn btn-ghost" onClick={load}>↻ Refresh</button>
      </div>

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 12, marginBottom: 20 }}>
        {[
          { label: 'Total', val: stats.total, color: '#94a3b8' },
          { label: 'Open', val: stats.open, color: '#ef4444' },
          { label: 'Acknowledged', val: stats.acknowledged, color: '#f59e0b' },
          { label: 'Resolved', val: stats.resolved, color: '#22c55e' },
          { label: 'High', val: stats.high, color: '#ef4444' },
          { label: 'Medium', val: stats.medium, color: '#f59e0b' },
        ].map(s => (
          <div key={s.label} className="card" style={{ textAlign: 'center', padding: '12px 8px' }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: s.color, fontFamily: 'JetBrains Mono, monospace' }}>{s.val ?? 0}</div>
            <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        <div>
          <label style={{ display: 'block', fontSize: 11, color: '#64748b', marginBottom: 4 }}>SEVERITY</label>
          <select value={severity} onChange={e => setSeverity(e.target.value)}>
            {SEVERITY_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 11, color: '#64748b', marginBottom: 4 }}>STATUS</label>
          <select value={status} onChange={e => setStatus(e.target.value)}>
            {STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#0a0e1a' }}>
              {['Title', 'Type', 'Severity', 'Status', 'Created', 'Action'].map(h => (
                <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: '#475569' }}>Loading...</td></tr>
            ) : alerts.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: '#475569' }}>No alerts found</td></tr>
            ) : alerts.map(a => {
              const sev = typeof a.severity === 'number' ? SEVERITY_NUM[a.severity] : a.severity?.toLowerCase();
              const st = typeof a.status === 'number' ? STATUS_NUM[a.status] : a.status?.toLowerCase();
              return (
                <tr key={a.id} style={{ borderTop: '1px solid #1e2d4a' }}>
                  <td style={{ padding: '12px 16px', fontSize: 13 }}>{a.title}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <code style={{ fontSize: 11, color: '#94a3b8', background: '#1a2540', padding: '2px 6px', borderRadius: 4 }}>{a.type}</code>
                  </td>
                  <td style={{ padding: '12px 16px' }}><span className={`badge badge-${sev}`}>{sev}</span></td>
                  <td style={{ padding: '12px 16px' }}><span className={`badge badge-${st}`}>{st}</span></td>
                  <td style={{ padding: '12px 16px', fontSize: 12, color: '#64748b' }}>{a.created_at?.slice(0, 19)?.replace('T', ' ') || a.createdAt?.slice(0, 19)?.replace('T', ' ')}</td>
                  <td style={{ padding: '12px 16px' }}>
                    {st === 'open' && (
                      <button className="btn btn-ghost" style={{ fontSize: 11, padding: '4px 10px' }}
                        disabled={updating === a.id} onClick={() => updateStatus(a.id, 'acknowledged')}>
                        Acknowledge
                      </button>
                    )}
                    {st === 'acknowledged' && (
                      <button className="btn btn-ghost" style={{ fontSize: 11, padding: '4px 10px', color: '#4ade80' }}
                        disabled={updating === a.id} onClick={() => updateStatus(a.id, 'resolved')}>
                        Resolve
                      </button>
                    )}
                    {st === 'resolved' && <span style={{ fontSize: 12, color: '#4ade80' }}>✓ Resolved</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
