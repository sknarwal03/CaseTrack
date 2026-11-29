import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const prototypePath = '/CaseTrack/pages/ai-assistant-prototype.html?syntheticDemo=1';

async function guardExternalRequests(page, externalRequests) {
  const origin = 'http://127.0.0.1:5195';
  await page.route('**/*', async route => {
    const requestUrl = new URL(route.request().url());
    if (requestUrl.origin !== origin) {
      externalRequests.push(requestUrl.origin);
      await route.abort();
      return;
    }
    await route.continue();
  });
}

test('desktop conversation and privacy egress guard', async ({ page }) => {
  const externalRequests = [];
  await guardExternalRequests(page, externalRequests);
  await page.goto(prototypePath);
  await expect(page.getByRole('button', { name: 'Ask CaseTrack' })).toBeVisible();
  await page.getByRole('button', { name: 'Ask CaseTrack' }).click();
  await expect(page.getByRole('dialog', { name: 'CaseTrack Assistant' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'How can I help?' })).toBeVisible();
  await page.getByRole('textbox', { name: 'Type a generic command' }).fill('What can you do?');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByText(/does not search cases or execute case actions/)).toBeVisible();
  await expect(page.getByRole('status')).toContainText('Local response ready.');
  await page.getByRole('textbox', { name: 'Type a generic command' }).fill('Find FIR 22/26');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByText(/stayed in this tab and was not sent/)).toBeVisible();
  expect(externalRequests).toEqual([]);
  await page.getByRole('button', { name: 'Clear conversation' }).click();
  await expect(page.getByRole('heading', { name: 'How can I help?' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Ask CaseTrack' })).toBeFocused();
});

test('mobile assistant fills viewport, works offline, and passes axe scan', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const externalRequests = [];
  await guardExternalRequests(page, externalRequests);
  await page.goto(prototypePath);
  await page.getByRole('button', { name: 'Ask CaseTrack' }).click();
  const panel = page.getByRole('dialog', { name: 'CaseTrack Assistant' });
  await expect(panel).toBeVisible();
  const box = await panel.boundingBox();
  expect(box.x).toBe(0);
  expect(box.y).toBe(0);
  expect(box.width).toBe(390);
  expect(box.height).toBe(844);
  const accessibility = await new AxeBuilder({ page }).analyze();
  expect(accessibility.violations).toEqual([]);
  await page.context().setOffline(true);
  await expect(page.getByRole('status').filter({ hasText: 'You appear to be offline' })).toBeVisible();
  await page.getByRole('button', { name: 'Show privacy status' }).click();
  await expect(page.getByText(/no FIR data source/)).toBeVisible();
  expect(externalRequests).toEqual([]);
});

test('existing CaseTrack page routes remain available as static HTML', async ({ request }) => {
  const routes = [
    'index.html', 'pages/login.html', 'pages/dashboard.html', 'pages/cases.html',
    'pages/fir-register.html', 'pages/fir-index.html', 'pages/fir-statusmap.html',
    'pages/disposed-cases.html', 'pages/po-cases.html', 'pages/report.html',
    'pages/settings.html', 'pages/admin-panel.html', 'pages/password-change.html',
    'pages/password-setup.html', 'pages/register-diary.html', 'pages/all-judges.html',
    'pages/manage-io.html'
  ];
  for (const route of routes) {
    const response = await request.get(`/CaseTrack/${route}`);
    expect(response.status(), route).toBe(200);
    expect(response.headers()['content-type']).toContain('text/html');
  }
});
