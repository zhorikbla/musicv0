import { apiRequest } from './client.js';

export async function loadProfile(token, signal) {
  const payload = await apiRequest('/profile', { token, signal });
  return payload.data.profile;
}

export async function updateProfile(input, token) {
  const payload = await apiRequest('/profile', { method: 'PATCH', token, body: input });
  return payload.data.profile;
}

export function changePassword(input, token) {
  return apiRequest('/profile/password', { method: 'PATCH', token, body: input });
}

export async function submitArtistVerification(input, token) {
  const payload = await apiRequest('/artist-verifications', { method: 'POST', token, body: input });
  return payload.data.verification;
}

export async function submitCommunityRequest(input, token) {
  const payload = await apiRequest('/community-requests', { method: 'POST', token, body: input });
  return payload.data.request;
}

export async function updateOwnCommunity(input, token) {
  const payload = await apiRequest('/communities/me', { method: 'PATCH', token, body: input });
  return payload.data.community;
}

export async function loadNotifications(token, signal) {
  const payload = await apiRequest('/notifications', { token, signal });
  return payload.data;
}

export function readNotification(id, token) {
  return apiRequest(`/notifications/${id}/read`, { method: 'PATCH', token });
}

export function readAllNotifications(token) {
  return apiRequest('/notifications/read-all', { method: 'PATCH', token });
}
