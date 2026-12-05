const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(payload?.error?.message || 'Не удалось выполнить запрос');
    error.code = payload?.error?.code;
    error.details = payload?.error?.details;
    throw error;
  }
  return payload.data;
}

export function registerAccount(input) {
  return request('/auth/register', { method: 'POST', body: JSON.stringify(input) });
}

export function loginAccount(input) {
  return request('/auth/login', { method: 'POST', body: JSON.stringify(input) });
}

export function loadCurrentUser(token, signal) {
  return request('/auth/me', { signal, headers: { Authorization: `Bearer ${token}` } });
}
