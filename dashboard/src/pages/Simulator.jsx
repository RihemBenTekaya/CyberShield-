import React, { useState, useRef } from 'react';
import { api } from '../services/api';

const SCENARIOS = [
  {
    id: 'brute_force',
    name: '💥 Brute Force Attack',
    description: 'Simulates 6 failed login attempts from the same IP in rapid succession. Triggers brute_force detection → HIGH alert.',
    steps: [
      { username: 'admin', password: 'wrong1', ip: '10.10.10.99' },
      { username: 'admin', password: 'wrong2', ip: '10.10.10.99' },
      { username: 'admin', password: 'wrong3', ip: '10.10.10.99' },
      { username: 'admin', password: 'wrong4', ip: '10.10.10.99' },
      { username: 'admin', password: 'wrong5', ip: '10.10.10.99' },
      { username: 'admin', password: 'wrong6', ip: '10.10.10.99' },
    ]
  },
  {
    id: 'suspicious_ip',
    name: '🌐 Suspicious IP Access',
    description: 'Simulates 2 failed logins from a new unknown IP. Triggers suspicious_ip detection → MEDIUM alert.',
    steps: [
      { username: 'john', password: 'bad1', ip: '203.0.113.42' },
      { username: 'john', password: 'bad2', ip: '203.0.113.42' },
    ]
  },
  {
    id: 'multi_wave',
    name: '🌊 Multi-Wave Attack',
    description: 'Simulates multiple attackers from different IPs — a coordinated campaign. Generates several incidents.',
    steps: [
      { username: 'root',  password: 'x', ip: '185.220.101.1' },
      { username: 'root',  password: 'x', ip: '185.220.101.1' },
      { username: 'root',  password: 'x', ip: '185.220.101.1' },
      { username: 'root',  password: 'x', ip: '185.220.101.1' },
      { username: 'root',  password: 'x', ip: '185.220.101.1' },
      { username: 'admin', password: 'x', ip: '91.108.4.11' },
      { username: 'admin', password: 'x', ip: '91.108.4.11' },
      { username: 'admin', password: 'x', ip: '91.108.4.11' },
      { username: 'admin', password: 'x', ip: '91.108.4.11' },
      { username: 'admin', password: 'x', ip: '91.108.4.11' },
    ]
  }
];

export default function Simulator() {
  const [running, setRunning] = useState(null);
  const [logs, setLogs] = useState([]);
  const logsRef = useRef(null);

  const addLog = (msg, type = 'info') => {
    const ts = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, { msg, type, ts }]);
    setTimeout(() => { if (logsRef.current) logsRef.current.scrollTop = logsRef.current.scrollHeight; }, 50);
  };

  const runScenario = async (scenario) => {
    setRunning(scenario.id);
    setLogs([]);
    addLog(`▶ Starting scenario: ${scenario.name}`, 'title');
    addLog(`  ${scenario.description}`, 'dim');
    addLog('', 'spacer');

    for (let i = 0; i < scenario.steps.length; i++) {
      const step = scenario.steps[i];
      addLog(`[${i + 1}/${scenario.steps.length}] POST /api/auth/login  username=${step.username}  ip=${step.ip}`, 'request');
      try {
        const res = await api.login(step.username, step.password);
        addLog(`  → ${res.success ? '✓ Login success' : '✗ Login failed: ' + res.message}`, res.success ? 'success' : 'error');
      } catch (err) {
        addLog(`  → Error: ${err.message}`, 'error');
      }
      await new Promise(r => setTimeout(r, 300));
    }

    addLog('', 'spacer');
    addLog('✅ Scenario complete. Check the Dashboard and Alerts tabs in ~5 seconds.', 'success');
    setRunning(null);
  };

  const LOG_COLORS = {
    title:   '#3b82f6',
    dim:     '#475569',
    request: '#94a3b8',
    success: '#4ade80',
    error:   '#f87171',
    spacer:  'transparent',
    info:    '#e2e8f0'
  };

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 600 }}>Attack Simulator</h1>
        <p style={{ color: '#64748b', fontSize: 13, marginTop: 2 }}>Demo scenarios to generate real threats, alerts, and reports</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, marginBottom: 24 }}>
        {SCENARIOS.map(s => (
          <div key={s.id} className="card" style={{ borderColor: running === s.id ? '#3b82f6' : '#1e2d4a', transition: 'border-color 0.2s' }}>
            <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>{s.name}</h3>
            <p style={{ fontSize: 13, color: '#64748b', marginBottom: 16, lineHeight: 1.5 }}>{s.description}</p>
            <div style={{ fontSize: 12, color: '#475569', marginBottom: 16 }}>
              {s.steps.length} requests · from {[...new Set(s.steps.map(x => x.ip))].length} IPs
            </div>
            <button
              className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center' }}
              disabled={!!running}
              onClick={() => runScenario(s)}
            >
              {running === s.id ? '⏳ Running...' : '▶ Run Scenario'}
            </button>
          </div>
        ))}
      </div>

      {/* Terminal log */}
      <div className="card" style={{ background: '#050810' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <span style={{ fontSize: 12, color: '#475569', fontFamily: 'JetBrains Mono, monospace' }}>● terminal output</span>
          <button className="btn btn-ghost" style={{ fontSize: 11, padding: '3px 8px' }} onClick={() => setLogs([])}>Clear</button>
        </div>
        <div ref={logsRef} style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12, maxHeight: 320, overflowY: 'auto', lineHeight: 1.8 }}>
          {logs.length === 0 ? (
            <span style={{ color: '#2d3a5a' }}>$ waiting for scenario...</span>
          ) : logs.map((l, i) => (
            l.type === 'spacer' ? <br key={i} /> :
            <div key={i} style={{ color: LOG_COLORS[l.type] || '#e2e8f0' }}>
              {l.type === 'request' ? '' : <span style={{ color: '#2d3a5a', marginRight: 8 }}>{l.ts}</span>}
              {l.msg}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
