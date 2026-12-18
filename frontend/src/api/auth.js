import { apiRequest } from './client.js';

async function request(path, options = {}) {
  const payload = await apiRequest(path, options);
  return payload.data;
}

export function registerAccount(input) {
  return request('/auth/register', { method: 'POST', body: input });
}

export function loginAccount(input) {
  return request('/auth/login', { method: 'POST', body: input });
}

export function loadCurrentUser(token, signal) {
  return request('/auth/me', { signal, token });
}
