import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, CartesianGrid } from 'recharts';
import { api, graphqlQuery } from '../services/api';

const COLORS = { high: '#ef4444', medium: '#f59e0b', low: '#22c55e' };
const TYPE_COLORS = ['#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];

const DASHBOARD_QUERY = `
  query GetDashboard {
    dashboardStats {
      totalThreats highSeverity mediumSeverity lowSeverity openAlerts resolvedAlerts
      byType { type count }
    }
    alerts(limit: 5) {
      alerts { id title severity status createdAt type }
    }
    topThreats(limit: 5) { ip count }
  }
`;

function StatCard({ label, value, color, icon }) {
  return (
    <div className="card" style={{ textAlign: 'center' }}>
      <div style={{ fontSize: 28, marginBottom: 6 }}>{icon}</div>
      <div style={{ fontSize: 32, fontWeight: 700, color: color || '#e2e8f0', fontFamily: 'JetBrains Mono, monospace' }}>{value}</div>
      <div style={{ fontSize: 12, color: '#64748b', marginTop: 4, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</div>
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const [gql, tl] = await Promise.all([
        graphqlQuery(DASHBOARD_QUERY),
        api.getTimeline()
      ]);
      setData(gql);
      // Group timeline by hour
      const grouped = {};
      (tl.points || []).forEach(p => {
        const h = p.timestamp?.slice(0, 13) || 'unknown';
        grouped[h] = (grouped[h] || 0) + 1;
      });
      setTimeline(Object.entries(grouped).map(([t, c]) => ({ time: t.slice(11), count: c })).slice(-12));
    } catch (err) {
      console.error('Dashboard load error:', err.message);
    }
    setLoading(false);
  };

  useEffect(() => { load(); const id = setInterval(load, 10000); return () => clearInterval(id); }, []);

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', flexDirection: 'column', gap: 16 }}>
      <div style={{ width: 40, height: 40, border: '3px solid #1e2d4a', borderTop: '3px solid #3b82f6', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      <p style={{ color: '#64748b', fontSize: 14 }}>Loading dashboard...</p>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  const stats = data?.dashboardStats || {};
  const alerts = data?.alerts?.alerts || [];
  const topThreats = data?.topThreats || [];
  const byType = (stats.byType || []).filter(t => t.count > 0);
  const severityData = [
    { name: 'High',   value: stats.highSeverity   || 0, color: '#ef4444' },
    { name: 'Medium', value: stats.mediumSeverity || 0, color: '#f59e0b' },
    { name: 'Low',    value: stats.lowSeverity    || 0, color: '#22c55e' }
  ].filter(d => d.value > 0);

  return (
    <div>
      <div style={{ marginBottom: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 600 }}>Security Dashboard</h1>
          <p style={{ color: '#64748b', fontSize: 13, marginTop: 2 }}>Real-time threat monitoring — auto-refreshes every 10s</p>
        </div>
        <button className="btn btn-ghost" onClick={load}>↻ Refresh</button>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 16, marginBottom: 24 }}>
        <StatCard label="Total Threats"    value={stats.totalThreats   || 0} color="#3b82f6" icon="⚠️" />
        <StatCard label="High Severity"    value={stats.highSeverity   || 0} color="#ef4444" icon="🔴" />
        <StatCard label="Medium Severity"  value={stats.mediumSeverity || 0} color="#f59e0b" icon="🟡" />
        <StatCard label="Low Severity"     value={stats.lowSeverity    || 0} color="#22c55e" icon="🟢" />
        <StatCard label="Open Alerts"      value={stats.openAlerts     || 0} color="#f59e0b" icon="🔔" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
        {/* Threats by type */}
        <div className="card">
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16, color: '#94a3b8' }}>Threats by Type</h3>
          {byType.length === 0 ? <p style={{ color: '#475569', fontSize: 13 }}>No threats yet — run the attack simulator</p> : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={byType}>
                <XAxis dataKey="type" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
                <Tooltip contentStyle={{ background: '#0f1629', border: '1px solid #1e2d4a', borderRadius: 8, color: '#e2e8f0' }} />
                <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]}>
                  {byType.map((_, i) => <Cell key={i} fill={TYPE_COLORS[i % TYPE_COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Severity distribution */}
        <div className="card">
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16, color: '#94a3b8' }}>Severity Distribution</h3>
          {severityData.length === 0 ? <p style={{ color: '#475569', fontSize: 13 }}>No data yet</p> : (
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={severityData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} dataKey="value">
                  {severityData.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#0f1629', border: '1px solid #1e2d4a', borderRadius: 8, color: '#e2e8f0' }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Timeline */}
      {timeline.length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16, color: '#94a3b8' }}>Alert Timeline</h3>
          <ResponsiveContainer width="100%" height={140}>
            <LineChart data={timeline}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2d4a" />
              <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 11 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#0f1629', border: '1px solid #1e2d4a', borderRadius: 8, color: '#e2e8f0' }} />
              <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
        {/* Recent alerts */}
        <div className="card">
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16, color: '#94a3b8' }}>Recent Alerts</h3>
          {alerts.length === 0 ? <p style={{ color: '#475569', fontSize: 13 }}>No alerts yet</p> : alerts.map(a => (
            <div key={a.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #1e2d4a' }}>
              <div>
                <p style={{ fontSize: 13, fontWeight: 500 }}>{a.title}</p>
                <p style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{a.createdAt?.slice(0, 19)?.replace('T', ' ')}</p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <span className={`badge badge-${a.severity?.toLowerCase()}`}>{a.severity}</span>
                <span className={`badge badge-${a.status?.toLowerCase()}`}>{a.status}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Top threat IPs */}
        <div className="card">
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16, color: '#94a3b8' }}>Top Threat IPs</h3>
          {topThreats.length === 0 ? <p style={{ color: '#475569', fontSize: 13 }}>No data yet</p> : topThreats.map((t, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #1e2d4a' }}>
              <code style={{ fontSize: 12, color: '#94a3b8' }}>{t.ip}</code>
              <span style={{ fontSize: 13, fontWeight: 600, color: '#f87171' }}>{t.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
