const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:4000';

function getToken() { return localStorage.getItem('cs_token'); }

async function request(method, path, body = null) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method, headers, body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || data.error || 'Request failed');
  return data;
}

export const api = {
  login:          (u, p) => request('POST', '/api/auth/login', { username: u, password: p }),
  register:       (u, e, p) => request('POST', '/api/auth/register', { username: u, email: e, password: p }),
  me:             () => request('GET', '/api/auth/me'),
  getThreats:     (params = {}) => request('GET', `/api/threats?${new URLSearchParams(params)}`),
  getThreatStats: () => request('GET', '/api/threats/stats'),
  getAlerts:      (params = {}) => request('GET', `/api/alerts?${new URLSearchParams(params)}`),
  getAlertStats:  () => request('GET', '/api/alerts/stats'),
  updateAlert:    (id, status) => request('PATCH', `/api/alerts/${id}/status`, { status }),
  getReportStats: () => request('GET', '/api/reports/stats'),
  getTopThreats:  () => request('GET', '/api/reports/top-threats?limit=10'),
  getTimeline:    () => request('GET', '/api/reports/timeline'),
};

export const graphqlQuery = async (query, variables = {}) => {
  const token = getToken();
  const res = await fetch(`${API_BASE}/graphql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify({ query, variables })
  });
  const data = await res.json();
  if (data.errors) throw new Error(data.errors[0].message);
  return data.data;
};
