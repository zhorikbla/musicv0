const baseUrl = process.env.SMOKE_API_URL || 'http://localhost:3000/api/v1';

async function request(path, { token, expected = [200], ...options } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  const payload = response.status === 204 ? null : await response.json();
  if (!expected.includes(response.status)) throw new Error(`${options.method || 'GET'} ${path}: ожидался ${expected.join('/')}, получен ${response.status} (${payload?.error?.code || 'unknown'})`);
  return payload;
}

async function login(email) {
  const payload = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password: 'MusNewsDemo2026!' }) });
  return payload.data.token;
}

const checks = [];
function passed(name) { checks.push(name); }

await request('/health'); passed('health');
await request('/openapi.json'); passed('openapi');
const [adminToken, userToken] = await Promise.all([login('admin@musnews.local'), login('listener@musnews.local')]); passed('auth');
const feed = await request('/posts?limit=5', { token: userToken });
if (!feed.data.length || !feed.page) throw new Error('Лента или пагинация пусты');
passed('feed');
await request('/posts?mode=fan&limit=5', { token: userToken }); passed('fan-mode');
await request('/search?q=скалли&limit=8'); passed('search');
await request('/charts'); passed('charts');
await request('/artists/scally-milano', { token: userToken }); passed('artist');
await request('/communities/shmani-sound', { token: userToken }); passed('community');
await request('/events?city=moscow', { token: userToken }); passed('events');
await request('/profile', { token: userToken }); passed('profile');
await request('/admin/overview', { token: userToken, expected: [403] }); passed('admin-rbac');
await request('/admin/overview', { token: adminToken }); passed('admin-overview');
await request('/posts', { method: 'POST', token: userToken, expected: [403], body: JSON.stringify({ author: { type: 'ADMIN' }, category: 'NEWS', title: 'Проверка прав', body: 'Обычный пользователь не должен публиковать', mentionedArtistIds: [], media: [] }) }); passed('post-author-rbac');

const post = feed.data.find((item) => item.reactions.length);
await request(`/posts/${post.id}/bookmark`, { method: 'POST', token: userToken, expected: [201] });
await request('/bookmarks', { token: userToken });
await request(`/posts/${post.id}/bookmark`, { method: 'DELETE', token: userToken, expected: [204] }); passed('bookmarks');
await request(`/posts/${post.id}/reaction`, { method: 'PUT', token: userToken, body: JSON.stringify({ optionId: post.reactions[0].id }) });
await request(`/posts/${post.id}/reaction`, { method: 'DELETE', token: userToken, expected: [204] }); passed('reactions');
await request('/posts', { method: 'POST', token: adminToken, expected: [400], body: JSON.stringify({ author: { type: 'ADMIN' }, category: 'NEWS', title: 'Проверка', body: 'Проверка запрещённого пути', mentionedArtistIds: [], media: [{ type: 'IMAGE', path: '../secret' }] }) }); passed('media-path-validation');

console.log(`Smoke OK: ${checks.join(', ')}`);
