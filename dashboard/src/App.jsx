import React, { useState, useEffect } from 'react';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Threats from './pages/Threats';
import Alerts from './pages/Alerts';
import Reports from './pages/Reports';
import Simulator from './pages/Simulator';
import './index.css';

const NAV = [
  { id: 'dashboard',  label: 'Dashboard',        icon: '📊' },
  { id: 'threats',    label: 'Incidents',         icon: '⚠️' },
  { id: 'alerts',     label: 'Alerts',            icon: '🔔' },
  { id: 'reports',    label: 'Reports',           icon: '📈' },
  { id: 'simulator',  label: 'Attack Simulator',  icon: '🎯' },
];

const PAGES = { dashboard: Dashboard, threats: Threats, alerts: Alerts, reports: Reports, simulator: Simulator };

export default function App() {
  const [user, setUser]     = useState(null);
  const [page, setPage]     = useState('dashboard');
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('cs_token');
    const role  = localStorage.getItem('cs_role');
    if (token) setUser({ token, role });
  }, []);

  const logout = () => {
    localStorage.clear();
    setUser(null);
  };

  if (!user) return <Login onLogin={u => setUser(u)} />;

  const PageComponent = PAGES[page] || Dashboard;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0a0e1a' }}>
      {/* Sidebar */}
      <aside style={{
        width: collapsed ? 60 : 220, flexShrink: 0,
        background: '#0d1526', borderRight: '1px solid #1e2d4a',
        display: 'flex', flexDirection: 'column',
        transition: 'width 0.2s ease', overflow: 'hidden'
      }}>
        {/* Logo */}
        <div style={{ padding: collapsed ? '20px 16px' : '20px 20px', borderBottom: '1px solid #1e2d4a', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 22, flexShrink: 0 }}>🛡️</span>
          {!collapsed && <span style={{ fontSize: 15, fontWeight: 700, color: '#e2e8f0', whiteSpace: 'nowrap' }}>CyberShield</span>}
        </div>

        {/* Nav items */}
        <nav style={{ flex: 1, padding: '12px 8px' }}>
          {NAV.map(n => (
            <button key={n.id} onClick={() => setPage(n.id)}
              style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                padding: collapsed ? '10px 12px' : '10px 12px',
                borderRadius: 8, border: 'none', cursor: 'pointer',
                background: page === n.id ? '#1e2d4a' : 'transparent',
                color: page === n.id ? '#e2e8f0' : '#64748b',
                fontSize: 13, fontWeight: page === n.id ? 600 : 400,
                marginBottom: 2, textAlign: 'left',
                transition: 'all 0.15s'
              }}>
              <span style={{ fontSize: 16, flexShrink: 0 }}>{n.icon}</span>
              {!collapsed && <span style={{ whiteSpace: 'nowrap' }}>{n.label}</span>}
            </button>
          ))}
        </nav>

        {/* Bottom: user + collapse */}
        <div style={{ padding: '12px 8px', borderTop: '1px solid #1e2d4a' }}>
          {!collapsed && (
            <div style={{ padding: '8px 12px', marginBottom: 8, background: '#0a0e1a', borderRadius: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#e2e8f0' }}>
                {localStorage.getItem('cs_role') === 'admin' ? '👑' : '👤'} {localStorage.getItem('cs_role') || 'user'}
              </div>
              <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>Authenticated</div>
            </div>
          )}
          <button onClick={() => setCollapsed(c => !c)} className="btn btn-ghost" style={{ width: '100%', justifyContent: 'center', padding: '8px', fontSize: 12 }}>
            {collapsed ? '→' : '← Collapse'}
          </button>
          <button onClick={logout} className="btn btn-ghost" style={{ width: '100%', justifyContent: 'center', padding: '8px', fontSize: 12, marginTop: 4, color: '#f87171' }}>
            {collapsed ? '⏻' : '⏻ Logout'}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main style={{ flex: 1, padding: 28, overflowY: 'auto', maxHeight: '100vh' }}>
        {/* Top bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, paddingBottom: 16, borderBottom: '1px solid #1e2d4a' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 12, color: '#475569' }}>CyberShield</span>
            <span style={{ color: '#1e2d4a' }}>/</span>
            <span style={{ fontSize: 12, color: '#94a3b8', fontWeight: 500 }}>{NAV.find(n => n.id === page)?.label}</span>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#22c55e', display: 'inline-block' }} />
            <span style={{ fontSize: 11, color: '#475569' }}>All services online</span>
          </div>
        </div>
        <PageComponent />
      </main>
    </div>
  );
}
