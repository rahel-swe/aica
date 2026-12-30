// Real browser and production components. Only HTTP responses are stubbed.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';

const server = process.env.AICA_TEST_URL
  ? null
  : await preview({
      configFile: false,
      preview: { host: '127.0.0.1', port: 4291, strictPort: true },
    });
const base = process.env.AICA_TEST_URL || 'http://127.0.0.1:4291';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
const errors = [];
const page = await browser.newPage({
  baseURL: base,
  viewport: { width: 1280, height: 900 },
});
page.setDefaultTimeout(90000);
page.on('pageerror', (error) => errors.push(error.message));
const button = (name) => page.getByRole('button', { name, exact: true });
const screenshot = async (name) => {
  if (process.env.AICA_SCREENSHOTS) {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: process.env.AICA_SCREENSHOTS + '/' + name + '.png',
    });
  }
};
const fit = async () =>
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    ),
    'page should fit viewport'
  );
async function checkArtwork() {
  const portraits = page.locator('.labHero image[href="/students.webp"]');
  assert.equal(await portraits.count(), 3);
  await portraits.first().evaluate(async (portrait) => {
    const photo = new Image();
    photo.src = portrait.getAttribute('href');
    await photo.decode();
    await document.fonts.ready;
  });
  const collisions = await page.locator('.trialCard').evaluateAll((cards) =>
    cards
      .filter((card) => {
        const art = card.querySelector('.trialArt').getBoundingClientRect();
        const range = document.createRange();
        const text = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
        while (text.nextNode()) {
          range.selectNodeContents(text.currentNode);
          if (
            [...range.getClientRects()].some(
              (line) =>
                line.top < art.bottom &&
                line.bottom > art.top &&
                line.left < art.right &&
                line.right > art.left
            )
          )
            return true;
        }
        return false;
      })
      .map((card) => card.getAttribute('href'))
  );
  assert.deepEqual(
    collisions,
    [],
    'trial artwork must leave room for the text'
  );
}

let loggedIn = false;
let aiEnabled = false;
let existingPlan = null;
let hasConversations = false;
const chat = {
  _id: 'past',
  title: 'First steps',
  updatedAt: '2026-01-02T12:00:00.000Z',
};
const chatMessage = {
  actions: [],
  followUps: [],
  cautions: [],
  contextUsed: [],
  createdAt: chat.updatedAt,
};
let triedReplacement = false;
const match = {
  id: 'm1',
  pathwaySlug: 'data-analysis',
  pathwayName: 'Data Analysis',
  matchPercent: 60,
  dimensionScores: { subjects: 0.6 },
  reasons: ['Your interest in math fits this work.'],
};
const writes = [];
let generationAttempts = 0;
await page.route('**/api/**', async (route) => {
  const request = route.request();
  const path = new URL(request.url()).pathname;
  const headers = {
    'Access-Control-Allow-Origin': base,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Headers': 'content-type',
  };
  if (request.method() === 'OPTIONS')
    return route.fulfill({ status: 204, headers });
  if (['POST', 'DELETE', 'PUT'].includes(request.method())) writes.push(path);
  let json = { success: true, data: {} };
  let status = 200;
  if (path.endsWith('/get-session'))
    json = loggedIn
      ? {
          session: {
            id: 'session',
            userId: 'student',
            expiresAt: '2099-01-01',
          },
          user: { id: 'student', name: 'Sam', email: 'sam@example.org' },
        }
      : null;
  if (path.endsWith('/dashboard'))
    json.data = {
      profile: { name: 'Sam' },
      recommendation: { hasRecommendations: true },
      nextActionType: 'continue_roadmap',
      roadmap: {
        hasRoadmap: true,
        progressPercent: 25,
        completedSteps: 1,
        totalSteps: 4,
        title: 'Studio practice',
        nextStep: { title: 'Interview two commuters', estimatedTime: '20 min' },
      },
    };
  if (path.endsWith('/users/me'))
    json.data = {
      aiEnabled,
      hasRoadmap: !!existingPlan,
      hasConversations,
      assessments: { pathwayAssessmentCompleted: true },
    };
  if (path.endsWith('/pathway-assessment/submit')) {
    assert.equal(Object.keys(request.postDataJSON()).length, 9);
    json.data = { submissionId: 's', savedAt: new Date().toISOString() };
  }
  if (path.endsWith('/recommendations/generate') && ++generationAttempts === 1)
    status = 503;
  if (
    path.endsWith('/recommendations/me') ||
    path.endsWith('/recommendations/generate')
  )
    json.data = { domains: [], pathways: [match] };
  if (path.endsWith('/pathways/data-analysis'))
    json.data = { title: 'Data Analysis' };
  if (path.endsWith('/roadmap-setup-assessment/status'))
    json.data = { completed: false };
  if (path.endsWith('/roadmaps/me')) json.data = existingPlan;
  if (path.endsWith('/roadmap-setup-assessment/submit')) {
    const answers = request.postDataJSON();
    assert.equal(answers.pickedPathwaySlug, 'data-analysis');
    assert.equal(Object.keys(answers).length, 6);
  }
  if (path.endsWith('/roadmaps/generate')) {
    if (!triedReplacement) {
      status = 503;
      triedReplacement = true;
    } else {
      existingPlan = { ...existingPlan, title: 'Revised plan' };
      json.data = existingPlan;
    }
  }
  if (path.endsWith('/advisor/conversations'))
    json.data = hasConversations ? [chat] : [];
  if (path.endsWith('/advisor/conversations/past'))
    json.data = {
      ...chat,
      messages: [
        {
          ...chatMessage,
          id: 'question',
          role: 'user',
          content: 'What should I try?',
        },
        {
          ...chatMessage,
          id: 'reply',
          role: 'assistant',
          content: 'Interview two commuters.',
          followUps: ['What next?'],
        },
      ],
    };
  if (path.endsWith('/advisor/chat')) {
    const payload = request.postDataJSON();
    assert.equal(payload.conversationId, 'past');
    assert.equal(payload.responseMode, 'deep');
    assert.equal(payload.message, 'What next?');
    const events = [
      {
        type: 'start',
        conversationId: 'past',
        questionId: 'new-question',
        messageId: 'new-reply',
      },
      { type: 'delta', content: 'Compare what they said.' },
      { type: 'done' },
    ];
    return route.fulfill({
      status,
      headers,
      contentType: 'text/event-stream',
      body: events.map((e) => 'data: ' + JSON.stringify(e) + '\n\n').join(''),
    });
  }
  await route.fulfill({ status, headers, json });
});

try {
  await page.goto('/');
  await page.locator('.trialCard').first().waitFor();
  assert.equal(await page.locator('.trialCard').count(), 3);
  await checkArtwork();
  await screenshot('lab');
  await page.locator('.design').first().click();
  await button('Travel offers').click();
  await button('Continue').click();
  await button('Check my work').click();
  await page.getByRole('alert').waitFor();
  await button('Active ticket').click();
  await button('Show ticket').click();
  await button('Check my work').click();
  await button('I want more').click();
  await page.getByRole('link', { name: /Explore this career/ }).click();
  await page.locator('#password').waitFor();
  assert.equal(new URL(page.url()).search, '?trial=design');
  await button('Show password').click();
  assert.equal(await page.locator('#password').getAttribute('type'), 'text');
  await screenshot('sign-in');
  await page.locator('a[href="/auth/sign-up?trial=design"]').click();
  await page.locator('#confirmPassword').waitFor();
  await page.locator('a[href="/try/design"]').click();
  await page.locator('.notelink').click();
  await page.reload();
  await page.locator('.entry.design').waitFor();
  await page.getByRole('button', { name: /Remove note/ }).click();
  assert.equal(await page.locator('.entry').count(), 0);
  await page.locator('.labLogo').click();
  await page.locator('.analysis').first().click();
  await button('Completion rate').click();
  assert.match(await page.locator('.plot').innerText(), /80%/);
  await page.locator('.course').nth(1).click();
  await button('Check my work').click();
  await button('Still curious').click();
  await page.locator('.labLogo').click();
  await page.locator('.planning').first().click();
  await page.setViewportSize({ width: 360, height: 800 });
  const stops = page.locator('.street button');
  await stops.nth(0).click();
  await stops.nth(7).click();
  await button('Check my work').click();
  await page.getByRole('alert').waitFor();
  await stops.nth(0).click();
  await stops.nth(7).click();
  await stops.nth(1).click();
  await stops.nth(5).click();
  await fit();
  await screenshot('bus');
  await button('Check my work').click();
  await button('Not for me').click();
  assert.deepEqual(writes, [], 'trials must work without sending account data');
  console.log(
    'PASS guest trials, incorrect decisions, recovery, local notebook, mobile layout'
  );

  for (const locale of ['fa', 'ps']) {
    await page
      .context()
      .addCookies([{ name: 'PARAGLIDE_LOCALE', value: locale, url: base }]);
    await page.goto('/');
    await page.waitForSelector('html[dir=rtl] .trialCard');
    await fit();
    await checkArtwork();
    await screenshot('lab-' + locale);
  }
  console.log('PASS Persian and Pashto phone layouts');
  loggedIn = true;
  await page
    .context()
    .addCookies([{ name: 'PARAGLIDE_LOCALE', value: 'en', url: base }]);
  await page.setViewportSize({ width: 1280, height: 960 });
  await page.goto('/app/dashboard');
  await page.getByText('Interview two commuters').waitFor();
  assert.equal(await page.locator('progress').getAttribute('value'), '25');
  await screenshot('dashboard');
  await page.goto('/pathway-assessment/welcome');
  const next = button('Next');
  const answer = async (id) =>
    page
      .locator('#' + id + ' label')
      .first()
      .click();
  await next.click();
  await page.getByRole('alert').waitFor();
  const strengths = page.locator('#strengths label');
  for (let i = 0; i < 3; i++) await strengths.nth(i).click();
  assert(await strengths.nth(3).locator('input').isDisabled());
  await answer('subjects');
  await answer('passions');
  await screenshot('profile');
  await next.click();
  await button('Back').click();
  assert.equal(await page.locator('#strengths :checked').count(), 3);
  await next.click();
  for (const id of ['learningPreference', 'workStyle', 'workEnvironment'])
    await answer(id);
  await next.click();
  for (const id of ['collaborationStyle', 'impact', 'goals']) await answer(id);
  await button('See my matches').click();
  await page.getByText('Your answers are saved. Retry matching.').waitFor();
  assert.equal(new URL(page.url()).pathname, '/pathway-assessment/welcome');
  await button('See my matches').click();
  await page.waitForURL('**/pathway-recommendations');
  assert.deepEqual(writes, [
    '/api/pathway-assessment/submit',
    '/api/recommendations/generate',
    '/api/recommendations/generate',
  ]);
  console.log(
    'PASS dashboard, chapter limits, backtracking and retry without duplicate submission'
  );
  await page.getByText('Data Analysis').waitFor();
  await page.locator('summary').click();
  await page.getByText('Your interest in math fits this work.').waitFor();
  assert.equal(await page.locator('a[href*="roadmap-setup"]').count(), 0);
  await page.goto('/roadmap-setup-assessment/current-stage');
  await page.getByText(/Creating a new plan is turned off/).waitFor();
  assert.equal(writes.length, 3);
  existingPlan = {
    _id: 'saved',
    pathwaySlug: 'data-analysis',
    title: 'Saved plan',
    summary: 'Practice',
    phases: [{ id: 'p', title: 'Begin', objective: 'Test your skills' }],
    steps: [
      {
        id: 's1',
        phaseId: 'p',
        title: 'Interview a learner',
        status: 'in_progress',
        why: 'Understand their goals',
      },
    ],
  };
  await page.reload();
  await page.getByText('Interview a learner').waitFor();
  assert.equal(await page.getByRole('link', { name: 'Edit plan' }).count(), 0);
  aiEnabled = true;
  await page.goto('/pathway-recommendations');
  await page.getByRole('link', { name: 'Create my plan' }).click();
  await page.locator('form fieldset').first().waitFor();
  assert.equal(writes.length, 3, 'selection alone should never write a setup');
  for (const group of await page.locator('form fieldset').all())
    await group.locator('label').first().click();
  await page.locator('form input[type=checkbox]:not([name])').check();
  await screenshot('setup');
  await button('Replace my plan').click();
  await page.getByRole('alert').waitFor();
  assert.equal(existingPlan.title, 'Saved plan');
  assert(!writes.includes('/api/roadmaps/saved'));
  await button('Replace my plan').click();
  await page.getByRole('heading', { name: 'Revised plan' }).waitFor();
  assert(!writes.includes('/api/roadmaps/saved'));
  console.log(
    'PASS local matches, read-only generation controls, setup validation and safe plan replacement'
  );
  aiEnabled = false;
  hasConversations = true;
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/app/advisor');
  const picker = page.getByRole('combobox', { name: 'Open a conversation' });
  await picker.selectOption('past');
  await page.getByText('Interview two commuters.').waitFor();
  await page.getByText(/New chats are turned off/).waitFor();
  assert.equal(await page.locator('textarea').count(), 0);
  for (const action of ['New chat', 'Retry last question', 'What next?'])
    assert.equal(await button(action).count(), 0);
  assert.equal(await button('Copy message').count(), 2);
  await fit();
  await screenshot('chat-history');
  await button('Delete').click();
  await button('Cancel').click();
  assert(!writes.some((path) => path.includes('advisor')));
  aiEnabled = true;
  await page.reload();
  await picker.selectOption('past');
  await page
    .getByRole('combobox', { name: 'Reply style' })
    .selectOption('deep');
  await button('What next?').click();
  await page.getByText('Compare what they said.').waitFor();
  assert.equal(await button('Retry last question').count(), 1);
  assert.equal(writes.filter((path) => path.includes('advisor')).length, 1);
  await fit();
  await screenshot('chat-enabled');
  await button('New chat').click();
  await page.locator('textarea').fill('Hello');
  assert.equal(await page.getByText('Compare what they said.').count(), 0);
  console.log(
    'PASS saved conversations, disabled chat actions, deletion cancellation, streamed answer and fresh chat'
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server?.close();
}
