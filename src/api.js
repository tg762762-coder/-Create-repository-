// Thin fetch wrapper for the Pi Local Quest Express API.

async function request(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Network error — is the server running?');
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getBootstrap: (username) =>
    request(`/api/bootstrap${username ? `?username=${encodeURIComponent(username)}` : ''}`),

  getQuests: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== 'all')
    ).toString();
    return request(`/api/quests${qs ? `?${qs}` : ''}`);
  },

  getQuest: (id) => request(`/api/quests/${encodeURIComponent(id)}`),

  createQuest: (payload) => request('/api/quests', { method: 'POST', body: payload }),

  submitProof: (id, payload) =>
    request(`/api/quests/${encodeURIComponent(id)}/submit`, { method: 'POST', body: payload }),

  approveQuest: (id, actor) =>
    request(`/api/quests/${encodeURIComponent(id)}/approve`, { method: 'POST', body: { actor } }),

  simulateSubmission: (id, actor) =>
    request(`/api/quests/${encodeURIComponent(id)}/simulate-submission`, {
      method: 'POST',
      body: { actor },
    }),

  getUser: (username) => request(`/api/users/${encodeURIComponent(username)}`),

  piAuth: (accessToken, user) =>
    request('/api/auth/pi', { method: 'POST', body: { accessToken, user } }),

  piApprove: (paymentId) => request('/api/pi/approve', { method: 'POST', body: { paymentId } }),

  piComplete: (paymentId, txid) =>
    request('/api/pi/complete', { method: 'POST', body: { paymentId, txid } }),

  piIncomplete: (paymentId) =>
    request('/api/pi/incomplete', { method: 'POST', body: { paymentId } }),

  health: () => request('/api/health'),
};
