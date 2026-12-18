import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const password = process.env.GRAFANA_ADMIN_PASSWORD;
if (!password) throw new Error('Temporary Grafana password not found');
const root = 'http://127.0.0.1:3001';
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 1600, height: 1500 }, deviceScaleFactor: 1 });
  const result = await context.request.post(root + '/login', { data: { user: 'admin', password } });
  if (!result.ok()) throw new Error('Grafana login failed');
  const page = await context.newPage();
  await page.goto(root + '/d/musnews/musnews?orgId=1&from=now-5m&to=now&kiosk');
  await page.getByText('API доступен', { exact: true }).first().waitFor({ state: 'visible', timeout: 60000 });
  await page.waitForTimeout(5000);
  await mkdir('staging-evidence', { recursive: true });
  await page.screenshot({ path: 'staging-evidence/grafana-dashboard.png', fullPage: true });
} finally {
  await browser.close();
}
