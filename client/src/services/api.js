const API_BASE = '/api';

async function request(path, options = {}) {
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  };

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, config);
  } catch {
    throw new Error(
      'Unable to reach the Cadence backend server. Please ensure the server is running.'
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = data?.message || `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return data;
}

export const api = {
  getHealth: () => request('/health'),

  // Tasks
  getTasks: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val && val !== 'All') query.set(key, val);
    });
    const qs = query.toString();
    return request(`/tasks${qs ? `?${qs}` : ''}`);
  },
  createTask: (payload) =>
    request('/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  updateTask: (id, payload) =>
    request(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteTask: (id) => request(`/tasks/${id}`, { method: 'DELETE' }),
  toggleTaskStatus: (id) => request(`/tasks/${id}/toggle`, { method: 'PATCH' }),
  recordTaskProgress: (id, payload) =>
    request(`/tasks/${id}/progress`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Settings
  getSettings: () => request('/settings'),
  updateSettings: (payload) =>
    request('/settings', { method: 'PUT', body: JSON.stringify(payload) }),

  // Planner
  getPlannerOverview: (days = 21) => request(`/planner?days=${days}`),
  getAvailableTimeMatches: (minutes) =>
    request(`/planner/available-time?minutes=${minutes}`),
  loadSampleData: (replace = false) =>
    request('/planner/seed', {
      method: 'POST',
      body: JSON.stringify({ replace }),
    }),
};
