import React, { useEffect, useState } from 'react';
import { api } from '../services/api';

const TYPE_OPTIONS = ['all', 'brute_force', 'suspicious_ip', 'phishing', 'privilege'];

export default function Threats() {
  const [incidents, setIncidents] = useState([]);
  const [stats, setStats] = useState({});
  const [typeFilter, setTypeFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (typeFilter !== 'all') params.type = typeFilter;
      const [res, s] = await Promise.all([api.getThreats(params), api.getThreatStats()]);
      setIncidents(res.incidents || []);
      setStats(s);
    } catch (err) { console.error(err.message); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [typeFilter]);

  const TYPE_COLOR = { brute_force: '#ef4444', suspicious_ip: '#f59e0b', phishing: '#8b5cf6', privilege: '#3b82f6' };

  return (
    <div>
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 600 }}>Threat Incidents</h1>
          <p style={{ color: '#64748b', fontSize: 13, marginTop: 2 }}>All detected security incidents</p>
        </div>
        <button className="btn btn-ghost" onClick={load}>↻ Refresh</button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12, marginBottom: 20 }}>
        {[
          { label: 'Total',        val: stats.total,       color: '#94a3b8' },
          { label: 'Brute Force',  val: stats.brute_force, color: '#ef4444' },
          { label: 'Suspicious IP',val: stats.suspicious,  color: '#f59e0b' },
          { label: 'Phishing',     val: stats.phishing,    color: '#8b5cf6' },
          { label: 'Privilege',    val: stats.privilege,   color: '#3b82f6' },
        ].map(s => (
          <div key={s.label} className="card" style={{ textAlign: 'center', padding: '12px 8px' }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: s.color, fontFamily: 'JetBrains Mono, monospace' }}>{s.val ?? 0}</div>
            <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div style={{ marginBottom: 16 }}>
        <label style={{ fontSize: 11, color: '#64748b', marginRight: 10, textTransform: 'uppercase' }}>Filter by type:</label>
        {TYPE_OPTIONS.map(t => (
          <button key={t} onClick={() => setTypeFilter(t)} className="btn btn-ghost"
            style={{ marginRight: 8, padding: '4px 12px', fontSize: 11, ...(typeFilter === t ? { background: '#1e2d4a', color: '#e2e8f0' } : {}) }}>
            {t.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#0a0e1a' }}>
              {['Type', 'Source IP', 'User', 'Description', 'Detected At'].map(h => (
                <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: '#475569' }}>Loading...</td></tr>
            ) : incidents.length === 0 ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: '#475569' }}>No incidents found — try the attack simulator!</td></tr>
            ) : incidents.map(i => (
              <tr key={i.id} style={{ borderTop: '1px solid #1e2d4a' }}>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: TYPE_COLOR[i.type] || '#94a3b8' }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: TYPE_COLOR[i.type] || '#94a3b8', flexShrink: 0 }} />
                    {i.type?.replace('_', ' ')}
                  </span>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <code style={{ fontSize: 12, color: '#94a3b8' }}>{i.source_ip || i.sourceIp || '—'}</code>
                </td>
                <td style={{ padding: '12px 16px', fontSize: 12, color: '#64748b' }}>{i.user_id || i.userId || '—'}</td>
                <td style={{ padding: '12px 16px', fontSize: 12, color: '#94a3b8', maxWidth: 320 }}>{i.description}</td>
                <td style={{ padding: '12px 16px', fontSize: 12, color: '#64748b' }}>
                  {(i.detected_at || i.detectedAt)?.slice(0, 19)?.replace('T', ' ')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
