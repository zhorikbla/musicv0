import { test, expect } from '@playwright/test';

test('guest loads live feed and opens a publication', async ({page}) => {
  const feed = page.waitForResponse(r => r.url().includes('/api/v1/posts?') && r.ok());
  await page.goto('/');
  const data = (await (await feed).json()).data;
  expect(data.length).toBeGreaterThan(0);
  await expect(page.getByText(data[0].title, { exact:true }).first()).toBeVisible();
  await page.goto('/posts/' + data[0].id);
  await expect(page.getByText(data[0].title, { exact:true }).first()).toBeVisible();
});
test('listener signs in through UI and opens own profile', async ({page}) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('listener@musnews.local');
  await page.getByLabel('Пароль', {exact:true}).fill('MusNewsDemo2026!');
  await page.getByRole('button', {name:'Войти', exact:true}).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto('/profile');
  await expect(page.getByText('@listener', {exact:true}).first()).toBeVisible();
});
test('source link is rendered for a publication created through API', async ({page,request}) => {
  const api = process.env.VITE_API_URL || 'http://127.0.0.1:3000/api/v1';
  const login = await request.post(api + '/auth/login', { data: { email:'admin@musnews.local', password:'MusNewsDemo2026!' } });
  expect(login.ok()).toBeTruthy();
  const token = (await login.json()).data.token;
  const headers = { Authorization:'Bearer ' + token };
  const creation = await request.post(api + '/posts', {headers, data: {
    author:{type:'ADMIN'}, category:'NEWS', title:'CI: источник публикации',
    body:'Интеграционная проверка внешней ссылки.', sourceUrl:'https://example.com/music',
    mentionedArtistIds:[], media:[],
  }});
  expect(creation.status()).toBe(201);
  const post = (await creation.json()).data.post;
  try {
    await page.goto('/posts/' + post.id);
    await expect(page.getByRole('link', {name:'Источник: example.com'})).toHaveAttribute('href','https://example.com/music');
  } finally { await request.delete(api + '/posts/' + post.id, {headers}); }
});
