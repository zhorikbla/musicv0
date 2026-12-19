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
    await expect(page.getByText('Просмотры: 1', {exact:true})).toBeVisible();
  } finally { await request.delete(api + '/posts/' + post.id, {headers}); }
});

test('opening a publication records a view and admin can inspect analytics', async ({page,request}) => {
  const api = process.env.VITE_API_URL || 'http://127.0.0.1:3000/api/v1';
  const login = await request.post(api + '/auth/login', { data: { email:'admin@musnews.local', password:'MusNewsDemo2026!' } });
  const token = (await login.json()).data.token;
  const headers = { Authorization:'Bearer ' + token };
  const creation = await request.post(api + '/posts', {headers, data: {
    author:{type:'ADMIN'}, category:'NEWS', title:'CI Week 3: UI аналитики',
    body:'Интеграционная проверка счетчика.', mentionedArtistIds:[], media:[],
  }});
  expect(creation.status()).toBe(201);
  const post = (await creation.json()).data.post;
  try {
    const recorded = page.waitForResponse(r => r.url().endsWith('/posts/' + post.id + '/read') && r.ok());
    await page.goto('/posts/' + post.id);
    expect((await (await recorded).json()).data.readCount).toBe(1);
    await expect(page.getByText('Просмотры: 1', {exact:true})).toBeVisible();
    await page.goto('/login');
    await page.getByLabel('Email').fill('admin@musnews.local');
    await page.getByLabel('Пароль', {exact:true}).fill('MusNewsDemo2026!');
    await page.getByRole('button', {name:'Войти', exact:true}).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto('/admin');
    await page.getByRole('button', {name:'Аналитика', exact:true}).click();
    await expect(page.getByRole('link', {name:post.title})).toBeVisible();
    await page.getByLabel('Период').selectOption('30');
    await expect(page.getByRole('link', {name:post.title})).toBeVisible();
  } finally { await request.delete(api + '/posts/' + post.id, {headers}); }
});

test('stored markup in a news body is displayed as text, not executed', async ({page,request}) => {
  const api = process.env.VITE_API_URL || 'http://127.0.0.1:3000/api/v1';
  const login = await request.post(api + '/auth/login', {data:{email:'admin@musnews.local',password:'MusNewsDemo2026!'}});
  const headers = {Authorization:'Bearer ' + (await login.json()).data.token};
  const text = '<img src=x onerror="window.__musnewsXss=1">';
  const create = await request.post(api + '/posts',{headers,data:{author:{type:'ADMIN'},category:'NEWS',title:'CI: security markup',body:text,media:[]}});
  expect(create.status()).toBe(201);
  const id = (await create.json()).data.post.id;
  try {
    await page.goto('/posts/' + id);
    await expect(page.getByText(text,{exact:true})).toBeVisible();
    await expect(page.getByText('Просмотры: 1',{exact:true})).toBeVisible();
    expect(await page.evaluate(() => window.__musnewsXss)).toBeUndefined();
    await expect(page.locator('img[src="x"]')).toHaveCount(0);
  } finally { await request.delete(api + '/posts/' + id,{headers}); }
});
