import { apiRequest } from './client.js';

export async function loadAdminOverview(token, query = '') {
  const payload = await apiRequest(`/admin/overview${query ? `?q=${encodeURIComponent(query)}` : ''}`, { token });
  return payload.data;
}

export function adminMutation(path, method, body, token) {
  return apiRequest(`/admin${path}`, { method, token, body });
}


export async function loadReadAnalytics(token, days, signal) {
  const payload = await apiRequest(`/admin/analytics?days=${days}`, { token, signal });
  return payload.data;
}
