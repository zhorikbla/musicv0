import { apiRequest, withQuery } from './client.js';

export async function loadPosts(filters, token, signal) {
  return apiRequest(withQuery('/posts', filters), { token, signal });
}

export async function loadPost(id, token, signal) {
  const payload = await apiRequest(`/posts/${id}`, { token, signal });
  return payload.data.post;
}

export async function recordPostRead(id, eventId, token, signal) {
  const payload = await apiRequest(`/posts/${id}/read`, { method: 'POST', token, signal, body: { eventId } });
  return payload.data;
}

export function saveReaction(postId, optionId, token) {
  return apiRequest(`/posts/${postId}/reaction`, { method: 'PUT', token, body: { optionId } });
}

export function removeReaction(postId, token) {
  return apiRequest(`/posts/${postId}/reaction`, { method: 'DELETE', token });
}

export function saveBookmark(postId, bookmarked, token) {
  return apiRequest(`/posts/${postId}/bookmark`, { method: bookmarked ? 'POST' : 'DELETE', token });
}

export async function loadBookmarks(token, signal) {
  const items = [];
  let cursor;
  do {
    const payload = await apiRequest(withQuery('/bookmarks', { limit: 50, cursor }), { token, signal });
    items.push(...payload.data);
    if (!payload.page?.hasMore) return items;
    const next = payload.page.nextCursor;
    if (!next || next === cursor) throw new Error('Некорректный курсор закладок');
    cursor = next;
  } while (cursor);
  return items;
}

export async function loadPostAuthors(token) {
  const payload = await apiRequest('/posts/authors', { token });
  return payload.data;
}

export async function createPost(input, token) {
  const payload = await apiRequest('/posts', { method: 'POST', token, body: input });
  return payload.data.post;
}

export async function updatePost(id, input, token) {
  const payload = await apiRequest(`/posts/${id}`, { method: 'PATCH', token, body: input });
  return payload.data.post;
}

export function deletePost(id, token) {
  return apiRequest(`/posts/${id}`, { method: 'DELETE', token });
}

export async function loadArtist(slug, token, signal) {
  const payload = await apiRequest(`/artists/${slug}`, { token, signal });
  return payload.data.artist;
}

export async function loadCommunity(slug, token, signal) {
  const payload = await apiRequest(`/communities/${slug}`, { token, signal });
  return payload.data.community;
}

export async function searchContent(query, signal) {
  const payload = await apiRequest(withQuery('/search', { q: query, limit: 8 }), { signal });
  return payload.data;
}

export async function loadEvents(filters, token, signal) {
  const payload = await apiRequest(withQuery('/events', filters), { token, signal });
  return payload.data;
}

export async function loadEvent(slug, token, signal) {
  const payload = await apiRequest(`/events/${slug}`, { token, signal });
  return payload.data.event;
}

export async function loadEventOptions(token) {
  const payload = await apiRequest('/events/options', { token });
  return payload.data;
}

export async function createEvent(input, token) {
  const payload = await apiRequest('/events', { method: 'POST', token, body: input });
  return payload.data.event;
}

export async function updateEvent(id, input, token) {
  const payload = await apiRequest(`/events/${id}`, { method: 'PATCH', token, body: input });
  return payload.data.event;
}

export function setEventAttendance(id, status, token) {
  return apiRequest(`/events/${id}/attendance`, { method: status ? 'PUT' : 'DELETE', token, body: status ? { status } : undefined });
}

export function setEventSubscription(id, subscribed, token) {
  return apiRequest(`/events/${id}/subscribe`, { method: subscribed ? 'POST' : 'DELETE', token });
}

export async function loadCharts(signal) {
  const payload = await apiRequest('/charts', { signal });
  return payload.data;
}
