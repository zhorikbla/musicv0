import { apiRequest } from './client.js';

export async function loadAdminOverview(token, query = '') {
  const payload = await apiRequest(`/admin/overview${query ? `?q=${encodeURIComponent(query)}` : ''}`, { token });
  return payload.data;
}

export function adminMutation(path, method, body, token) {
  return apiRequest(`/admin${path}`, { method, token, body });
}
