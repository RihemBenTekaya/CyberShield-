import React, { useState } from 'react';
import { api } from '../services/api';

export default function Login({ onLogin }) {
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = async e => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const res = await api.login(form.username, form.password);
      if (res.success) {
        localStorage.setItem('cs_token', res.token);
        localStorage.setItem('cs_role', res.role);
        onLogin(res);
      } else {
        setError(res.message || 'Login failed');
      }
    } catch (err) { setError(err.message); }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #0a0e1a 0%, #0f1629 100%)' }}>
      <div style={{ width: 380 }}>
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🛡️</div>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: '#e2e8f0', letterSpacing: '-0.5px' }}>CyberShield</h1>
          <p style={{ color: '#64748b', marginTop: 6, fontSize: 14 }}>Security Incident Detection Platform</p>
        </div>

        <div className="card">
          <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 20, color: '#e2e8f0' }}>Sign in</h2>
          <form onSubmit={handle}>
            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', fontSize: 12, color: '#64748b', marginBottom: 6 }}>Username</label>
              <input
                style={{ width: '100%' }}
                placeholder="admin"
                value={form.username}
                onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                required
              />
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 12, color: '#64748b', marginBottom: 6 }}>Password</label>
              <input
                style={{ width: '100%' }}
                type="password"
                placeholder="••••••••"
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                required
              />
            </div>
            {error && <p style={{ color: '#f87171', fontSize: 13, marginBottom: 14 }}>{error}</p>}
            <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '10px' }} disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
          <p style={{ fontSize: 12, color: '#475569', marginTop: 16, textAlign: 'center' }}>
            Default: <code style={{ color: '#94a3b8' }}>admin / Admin@123</code>
          </p>
        </div>
      </div>
    </div>
  );
}
