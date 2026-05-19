import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { graphqlQuery } from '../services/api';

const REPORT_QUERY = `
  query GetReport($period: ReportPeriod!, $date: String!) {
    report(period: $period, date: $date) {
      id period date total
      byType     { type count }
      bySeverity { severity count }
    }
    topThreats(limit: 8) { ip count lastSeen }
  }
`;

export default function Reports() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('daily');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const load = async () => {
    setLoading(true);
    try {
      const res = await graphqlQuery(REPORT_QUERY, { period, date });
      setData(res);
    } catch (err) { console.error(err.message); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [period, date]);

  const COLORS = ['#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];
  const SEV_COLORS = { high: '#ef4444', medium: '#f59e0b', low: '#22c55e' };

  const report = data?.report || {};
  const tops = data?.topThreats || [];

  return (
    <div>
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 600 }}>Reports</h1>
          <p style={{ color: '#64748b', fontSize: 13, marginTop: 2 }}>Analytics powered by GraphQL</p>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <select value={period} onChange={e => setPeriod(e.target.value)}>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
          </select>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} />
          <button className="btn btn-primary" onClick={load}>Run Query</button>
        </div>
      </div>

      {/* GraphQL badge */}
      <div style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ background: 'rgba(225,0,152,0.15)', color: '#e10098', border: '1px solid rgba(225,0,152,0.3)', padding: '4px 12px', borderRadius: 999, fontSize: 12, fontWeight: 600 }}>
          ⬡ GraphQL
        </span>
        <code style={{ fontSize: 11, color: '#475569' }}>query Report(period: {period}, date: {date})</code>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#475569' }}>Running GraphQL query...</div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 24 }}>
            {[
              { label: 'Total Incidents', val: report.total || 0, color: '#3b82f6' },
              ...((report.bySeverity || []).map(s => ({
                label: s.severity + ' severity',
                val: s.count,
                color: SEV_COLORS[s.severity?.toLowerCase()] || '#94a3b8'
              })))
            ].slice(0, 4).map((s, i) => (
              <div key={i} className="card" style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 28, fontWeight: 700, color: s.color, fontFamily: 'JetBrains Mono, monospace' }}>{s.val}</div>
                <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: 4 }}>{s.label}</div>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
            <div className="card">
              <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16, color: '#94a3b8' }}>Incidents by Type</h3>
              {!report.byType?.length ? <p style={{ color: '#475569', fontSize: 13 }}>No data for this period</p> : (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={report.byType || []}>
                    <XAxis dataKey="type" tick={{ fill: '#64748b', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: '#0f1629', border: '1px solid #1e2d4a', borderRadius: 8, color: '#e2e8f0' }} />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {(report.byType || []).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="card">
              <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16, color: '#94a3b8' }}>Top Attacking IPs</h3>
              {tops.length === 0 ? <p style={{ color: '#475569', fontSize: 13 }}>No data yet</p> : (
                <div>
                  {tops.map((t, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid #1e2d4a' }}>
                      <span style={{ fontSize: 12, color: '#475569', width: 20 }}>#{i + 1}</span>
                      <code style={{ flex: 1, fontSize: 12, color: '#94a3b8' }}>{t.ip}</code>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: Math.max(20, (t.count / tops[0].count) * 80), height: 6, background: '#ef4444', borderRadius: 3, opacity: 0.7 }} />
                        <span style={{ fontSize: 13, fontWeight: 700, color: '#f87171', fontFamily: 'JetBrains Mono, monospace' }}>{t.count}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
