// Invoked by the server integration suite with its own temporary database.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const { CLIENT_URL, VITE_API_URL } = process.env;
assert.match(VITE_API_URL ?? '', /^http:\/\/127\.0\.0\.1:\d+$/);
assert.equal(CLIENT_URL, 'http://127.0.0.1:4292');

const server = await createServer({
  server: { host: '127.0.0.1', port: 4292, strictPort: true, hmr: false },
  logLevel: 'error',
});
await server.listen();
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  const page = await browser.newPage({
    baseURL: CLIENT_URL,
    viewport: { width: 1280, height: 900 },
    reducedMotion: 'reduce',
  });
  const errors = [];
  const requests = [];
  page.setDefaultTimeout(20000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (response) => {
    const url = new URL(response.url());
    if (url.pathname.startsWith('/api/')) {
      if (url.origin !== VITE_API_URL || response.status() >= 400)
        errors.push([url.pathname, response.status()]);
      requests.push(url.pathname);
    }
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const link = (name) => page.getByRole('link', { name, exact: true });
  const fill = (id, text) => page.locator('#' + id).fill(text);
  const screenshot = async (name) => {
    if (!process.env.AICA_SCREENSHOTS) return;
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: process.env.AICA_SCREENSHOTS + '/real-' + name + '.png',
    });
  };
  const signup = async (name, password) => {
    await page.locator('a[href="/auth/sign-up"]').click();
    await fill('name', name);
    await fill('email', name + '@example.org');
    await fill('password', password);
    await fill('confirmPassword', password);
    await page.locator('button[type=submit]').click();
    await page.locator('#strengths').waitFor();
  };
  const signout = async () => {
    await link('Settings').click();
    await button('Sign Out').click();
    await page.waitForURL(CLIENT_URL + '/');
    await link('Sign in').waitFor();
  };
  const save = async (area) => {
    await area.locator('button[aria-pressed=false]').first().click();
    await area.locator('button[aria-pressed=true]:enabled').first().waitFor();
  };
  const password = randomUUID();
  try {
    await page.goto('/');
    await signup('Mina', password);
    for (const group of [
      ['strengths', 'subjects', 'passions'],
      ['learningPreference', 'workStyle', 'workEnvironment'],
      ['collaborationStyle', 'impact', 'goals'],
    ]) {
      for (const id of group)
        await page
          .locator('#' + id + ' label')
          .first()
          .click();
      await button(group.includes('goals') ? 'See my matches' : 'Next').click();
    }
    await page.waitForURL('**/pathway-recommendations');
    await link('View career').first().waitFor();
    assert.equal(await link('View career').count(), 5);
    assert.equal(await link('Advisor').count(), 0);
    assert.equal(await link('My plan').count(), 0);
    await page.locator('ol summary').first().click();
    await screenshot('matches');
    await link('View career').first().click();
    await page.waitForURL('**/app/pathways/*');
    const first = new URL(page.url()).pathname;
    await save(page.locator('.appPage'));
    await link('Explore').click();
    const second = first.endsWith('data-analysis')
      ? 'Software Development'
      : 'Data Analysis';
    const search = page.getByRole('searchbox');
    await search.fill(second);
    const card = page
      .locator('[data-slot="card"]')
      .filter({ has: link(second) });
    await save(card);
    await link('Saved').click();
    await page.locator('details[open] dl').waitFor();
    await page.reload();
    await page.locator('details[open] dl').waitFor();
    assert.equal(await page.locator('button[aria-pressed=true]').count(), 2);
    await screenshot('saved');
    console.log(
      'PASS account, assessment, ranked matches, search, saving and comparison across reload'
    );
    await link('Settings').click();
    await fill('profile-name', 'Mina Noor');
    await button('Save Changes').click();
    await page.getByText('Profile updated successfully.').waitFor();
    await button('Light').click();
    await page.reload();
    await button('Light').waitFor();
    assert.equal(await page.locator('#profile-name').inputValue(), 'Mina Noor');
    assert.equal(await button('Light').getAttribute('aria-pressed'), 'true');
    await button('Dark').click();
    await signout();

    await signup('Nadia', randomUUID());
    await page.locator('a[href="/app/dashboard"]').click();
    await link('Saved').click();
    await page.getByText(/haven't saved/).waitFor();
    assert.equal(await page.locator('button[aria-pressed=true]').count(), 0);
    await signout();
    await link('Sign in').click();
    await fill('email', 'Mina@example.org');
    await fill('password', password);
    await page.locator('button[type=submit]').click();
    await page.waitForURL('**/app/dashboard');
    await page.getByRole('heading', { name: /Mina/ }).waitFor();
    await page.setViewportSize({ width: 375, height: 800 });
    await link('Saved').click();
    await page.locator('details[open] dl').waitFor();
    assert.equal(await page.locator('button[aria-pressed=true]').count(), 2);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    );
    await screenshot('saved-phone');
    await page.locator('button[aria-pressed=true]').first().click();
    await page.locator('details dl').waitFor({ state: 'detached' });
    assert.equal(await page.locator('button[aria-pressed=true]').count(), 1);
    await link('Settings').click();
    await button('Delete Account').click();
    await button('Keep Account').click();
    await link('Change Password').click();
    const nextPassword = randomUUID();
    await fill('currentPassword', password);
    await fill('newPassword', nextPassword);
    await button('Change').click();
    await page.waitForURL('**/auth/change-password-success');
    await link('Sign in').click();
    await fill('email', 'Mina@example.org');
    await fill('password', nextPassword);
    await page.locator('button[type=submit]').click();
    await page.waitForURL('**/app/dashboard');
    await link('Saved').click();
    await page.locator('button[aria-pressed=true]').waitFor();
    assert.equal(await page.locator('button[aria-pressed=true]').count(), 1);
    console.log(
      'PASS cancel deletion, change password, sign in again, retain the remaining career'
    );
    assert(requests.includes('/api/recommendations/generate'));
    assert(
      !requests.some((path) =>
        /advisor\/chat|roadmaps\/generate|\/explanation/.test(path)
      )
    );
    assert.deepEqual(errors, []);
    console.log(
      'PASS name and theme persistence, sign out, two-account isolation and return on mobile without AI'
    );
  } catch (error) {
    console.error(
      'Journey stopped at',
      new URL(page.url()).pathname,
      errors,
      requests.slice(-10)
    );
    await screenshot('failure');
    throw error;
  }
} finally {
  await browser?.close();
  await server.close();
}
