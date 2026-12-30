import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test';
import { once } from 'node:events';
import type { Server } from 'node:http';
import mongoose from 'mongoose';
import { dashboardApiResponseSchema } from '@contracts/shared/schemas/dashboard-schema';

// A fresh database on loopback only. Never reuse the developer's URI or secrets.
const database = 'aica_test_' + crypto.randomUUID().replaceAll('-', '');
const origin = 'http://127.0.0.1:4292';
Object.assign(process.env, {
  NODE_ENV: 'test',
  environment: 'test',
  ARCJET_KEY: '',
  BRAVE_SEARCH_API_KEY: '',
  TAVILY_API_KEY: '',
  DB_NAME: database,
  MONGODB_URI: 'mongodb://127.0.0.1:27017/' + database,
  BETTER_AUTH_SECRET: crypto.randomUUID() + crypto.randomUUID(),
  BETTER_AUTH_URL: 'http://127.0.0.1:5000',
  CLIENT_URL: origin,
  CLOUDFLARE_API_TOKEN: '',
  CLOUDFLARE_ACCOUNT_ID: '',
});
let server: Server;
let base: string;

async function seedCatalog() {
  const seed = Bun.spawn(
    [process.execPath, '--no-env-file', 'src/scripts/seed-pathway-domain.ts'],
    {
      env: {
        MONGODB_URI: 'mongodb://127.0.0.1:27017/' + database,
        DB_NAME: database,
      },
      stdout: 'inherit',
      stderr: 'inherit',
    }
  );
  expect(await seed.exited).toBe(0);
}

beforeAll(async () => {
  await seedCatalog();
  const { default: app } = await import('../app');
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No test port');
  base = 'http://127.0.0.1:' + address.port;
}, 30000);

afterAll(async () => {
  server?.close();
  if (mongoose.connection.name === database)
    await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

async function signup(name: string) {
  const res = await fetch(base + '/api/auth/sign-up/email', {
    method: 'POST',
    headers: { origin, 'content-type': 'application/json' },
    body: JSON.stringify({
      name,
      email: name + '@example.org',
      password: crypto.randomUUID(),
    }),
  });
  const body = await res.json();
  expect(res.ok).toBe(true);
  const cookie = res.headers
    .getSetCookie()
    .map((value) => value.split(';')[0])
    .join('; ');
  expect(cookie).toContain('session_token');
  return { cookie, id: body.user.id };
}

async function api(
  cookie: string,
  path: string,
  body?: object,
  status = 200,
  method = body ? 'POST' : 'GET'
) {
  const res = await fetch(base + '/api/' + path, {
    headers: { cookie, origin, 'content-type': 'application/json' },
    method,
    body: JSON.stringify(body),
  });
  const json = await res.json();
  expect(res.status, path + ' ' + json.message).toBe(status);
  return json;
}

test('local startup preserves authentication and refuses generation before any writes', async () => {
  expect((await fetch(base + '/health')).ok).toBe(true);
  expect((await fetch(base + '/api/admin/pathways')).status).toBe(404);
  const { cookie } = await signup('Amin');
  expect((await api(cookie, 'users/me')).data).toMatchObject({
    aiEnabled: false,
    hasRoadmap: false,
    hasConversations: false,
  });
  for (const path of ['advisor/chat', 'roadmaps/generate']) {
    await api('', path, {}, 401);
    expect(await api(cookie, path, {}, 503)).toMatchObject({
      success: false,
      code: 'AI_UNAVAILABLE',
    });
  }
  expect((await api(cookie, 'advisor/conversations')).data).toEqual([]);
  expect((await api(cookie, 'roadmaps/me')).data).toBeNull();
});

test('profiles, matching, explanations and saved careers stay account scoped without AI', async () => {
  const { cookie } = await signup('Sam');
  const second = await signup('Mo');
  const dashboard = async () =>
    dashboardApiResponseSchema.parse(await api(cookie, 'dashboard')).data;
  expect((await dashboard()).nextActionType).toBe('complete_onboarding');
  await api(cookie, 'pathway-assessment/submit', {}, 400);
  const answers = {
    strengths: ['analytical', 'problem_solving'],
    passions: ['tech'],
    subjects: 'math',
    learningPreference: ['practice'],
    workStyle: ['build'],
    workEnvironment: ['remote'],
    collaborationStyle: 'small_team',
    impact: ['create'],
    goals: 'growth',
  };
  const submission = await api(cookie, 'pathway-assessment/submit', answers);
  expect(submission.data.submissionId).toBeTruthy();
  expect(Date.parse(submission.data.savedAt)).toBeGreaterThan(0);
  await api(cookie, 'recommendations/generate', {});
  const matches = (await api(cookie, 'recommendations/me')).data.pathways;
  expect(matches).toHaveLength(188);
  expect((await dashboard()).nextActionType).toBe('review_recommendations');
  const best = matches[0];
  expect(best.reasons.length).toBeGreaterThan(0);
  const why = 'recommendations/' + best.id + '/explanation';
  expect((await api(cookie, why, undefined, 503)).code).toBe('AI_UNAVAILABLE');
  const { recommendationRepository } =
    await import('../src/repositories/recommendation-repository');
  const savedMatch = await recommendationRepository.findOneByIdAndUserId(
    best.id,
    (await api(cookie, 'users/me')).data.user.id
  );
  await recommendationRepository.updateExplanation(
    savedMatch!,
    'Saved advice',
    'test'
  );
  const repeated = await api(cookie, 'recommendations/generate', {});
  expect(repeated.data.pathways[0].id).toBe(best.id);
  expect((await api(cookie, why)).data.explanation).toBe('Saved advice');
  await api(second.cookie, why, undefined, 404);
  await api(cookie, 'pathway-assessment/submit', {
    ...answers,
    goals: 'money',
  });
  await api(cookie, 'recommendations/generate', {});
  expect((await api(cookie, why, undefined, 503)).code).toBe('AI_UNAVAILABLE');
  expect(
    (await api(second.cookie, 'recommendations/me')).data.pathways
  ).toEqual([]);
  const path = (await api(cookie, 'pathways/' + best.pathwaySlug)).data;
  await api(cookie, 'saved-resources', {
    resourceType: 'pathway',
    resourceId: path.id,
  });
  expect(
    (await api(cookie, 'saved-resources/pathways')).data.items[0].slug
  ).toBe(best.pathwaySlug);
  expect(
    (await api(second.cookie, 'saved-resources/pathways')).data.items
  ).toEqual([]);
});

test('exploring the catalog visits every path once and searches by the selected language', async () => {
  const { cookie } = await signup('Fatima');
  const slugs: string[] = [];
  let cursor = '';
  do {
    const { data } = await api(
      cookie,
      'pathways?limit=12' + (cursor ? '&cursor=' + cursor : '')
    );
    slugs.push(...data.items.map((item: { slug: string }) => item.slug));
    cursor = data.nextCursor;
    expect(slugs.length).toBeLessThanOrEqual(188);
  } while (cursor);
  expect(new Set(slugs).size).toBe(188);
  for (const locale of ['fa', 'ps']) {
    const localized = cookie + '; PARAGLIDE_LOCALE=' + locale;
    const path = (await api(localized, 'pathways/software-development')).data;
    const hits = await api(
      localized,
      'pathways?search=' + encodeURIComponent(path.title)
    );
    expect(
      hits.data.items.some((item: { slug: string }) => item.slug === path.slug)
    ).toBe(true);
  }
  expect((await api(cookie, 'pathways?search=%5B')).data.items).toEqual([]);
});

test('re-seeding keeps saved career references and stable profile IDs', async () => {
  const { cookie } = await signup('Lina');
  const path = (await api(cookie, 'pathways/software-development')).data;
  await api(cookie, 'saved-resources', {
    resourceType: 'pathway',
    resourceId: path.id,
  });
  const { PathwayModel } = await import('../src/models/pathway-model');
  const before = await PathwayModel.findById(path.id).lean();
  await seedCatalog();
  const after = await PathwayModel.findById(path.id).lean();
  expect(after?.matchProfileId).toEqual(before?.matchProfileId);
  expect(after?.taxonomyNodeIds).toEqual(before?.taxonomyNodeIds);
  expect((await api(cookie, 'saved-resources/pathways')).data.items[0].id).toBe(
    path.id
  );
});

test('only explicit choices are saved and a failed plan replacement keeps progress', async () => {
  const { cookie, id } = await signup('Noor');
  const setup = 'roadmap-setup-assessment/submit';
  const preferences = {
    currentStage: 'graduate',
    weeklyTime: 'medium',
    timeline: 'medium',
    roadmapStyle: 'balanced',
    constraints: [],
  };
  await api(cookie, setup, { pickedPathwaySlug: 'software-development' }, 400);
  await api(
    cookie,
    setup,
    { ...preferences, pickedPathwaySlug: 'no-such-career' },
    400
  );
  expect(
    (await api(cookie, 'roadmap-setup-assessment/status')).data.completed
  ).toBe(false);
  await api(cookie, setup, {
    ...preferences,
    pickedPathwaySlug: 'software-development',
  });
  const { AdvisorConversationModel } =
    await import('../src/models/advisor-conversation-model');
  const history = await AdvisorConversationModel.create({
    userId: id,
    title: 'First steps',
    messages: [],
    contextSnapshot: { mode: 'career' },
  });
  expect(
    (await api(cookie, 'advisor/conversations/' + history._id)).data.title
  ).toBe('First steps');

  const llm = await import('../src/llm/llm-client');
  const generate = spyOn(llm, 'createTextCompletion');
  const phases = ['start', 'practice', 'finish'].map((phase, i) => ({
    id: phase,
    phase,
    title: phase,
    objective: 'Learn',
    order: i + 1,
  }));
  const steps = phases.map(({ id }, i) => ({
    id: 'task' + i,
    title: 'Work ' + i,
    why: 'Practice',
    phaseId: id,
    order: 1,
  }));
  generate.mockResolvedValueOnce(
    JSON.stringify({
      title: 'First plan',
      summary: 'A small project',
      phases,
      steps,
    })
  );
  generate.mockRejectedValueOnce(new Error('Test failure'));
  process.env.CLOUDFLARE_ACCOUNT_ID = 'test';
  process.env.CLOUDFLARE_API_TOKEN = 'test';
  try {
    expect((await api(cookie, 'users/me')).data.aiEnabled).toBe(true);
    const plan = (await api(cookie, 'roadmaps/generate', {})).data;
    const prompt = generate.mock.calls[0]![0];
    expect(prompt).toContain('Software Development');
    expect(prompt).not.toContain(id);
    expect(plan.steps[0].id).toBe('task0');
    const update = 'roadmaps/' + plan._id + '/steps/task0';
    const second = await signup('Zara');
    await api(second.cookie, update, { status: 'completed' }, 404, 'PUT');
    await api(cookie, update, { status: 'completed' }, 200, 'PUT');
    await api(cookie, 'roadmaps/generate', {}, 400);
  } finally {
    generate.mockRestore();
    process.env.CLOUDFLARE_ACCOUNT_ID = '';
    process.env.CLOUDFLARE_API_TOKEN = '';
  }
  expect((await api(cookie, 'users/me')).data).toMatchObject({
    aiEnabled: false,
    hasRoadmap: true,
    hasConversations: true,
  });
  const saved = (await api(cookie, 'roadmaps/me')).data;
  expect(saved.title).toBe('First plan');
  expect(saved.steps.map((s: { status: string }) => s.status)).toEqual([
    'completed',
    'in_progress',
    'pending',
  ]);
  expect(saved.phases.map((p: { status: string }) => p.status)).toEqual([
    'completed',
    'in_progress',
    'pending',
  ]);
  const dashboard = (await api(cookie, 'dashboard')).data;
  expect(dashboard.nextActionType).toBe('continue_roadmap');
  expect(dashboard.roadmap.nextStep.id).toBe('task1');
});

test('advisor retains the last answer on errors and only rewrites the owner’s latest turn', async () => {
  const first = await signup('Farah');
  const second = await signup('Omar');
  const completion = await import('../src/llm/advisor-chat-completion');
  const generate = spyOn(completion, 'runAdvisorCompletion');
  let answer = 'Start with a short course.';
  generate.mockImplementation(async (_, _history, _mode, callbacks) => {
    if (!answer) throw new Error('Simulated loss of connection');
    callbacks.onDelta(answer);
    return { content: answer, toolCalls: [], searchResults: [] };
  });
  const message = 'څنګه پیل وکړم؟';
  async function send(cookie: string, input: object = {}) {
    const response = await fetch(base + '/api/advisor/chat', {
      method: 'POST',
      headers: { cookie, origin, 'content-type': 'application/json' },
      body: JSON.stringify({ message, messageId: null, ...input }),
    });
    expect(response.status).toBe(200);
    const events = (await response.text())
      .trim()
      .split('\n\n')
      .map((e) => JSON.parse(e.slice(6)));
    return events;
  }

  process.env.CLOUDFLARE_ACCOUNT_ID = 'test';
  process.env.CLOUDFLARE_API_TOKEN = 'test';
  try {
    const events = await send(first.cookie);
    expect(events.map((e) => e.type)).toEqual([
      'start',
      'delta',
      'metadata',
      'done',
    ]);
    const { conversationId, questionId } = events[0];
    const path = 'advisor/conversations/' + conversationId;
    const read = async () => (await api(first.cookie, path)).data;
    const initial = await read();
    expect(initial.title).toBe(message);
    expect(initial.messages[0].id).toBe(questionId);
    expect(initial.messages[1].content).toBe(answer);
    const retry = {
      conversationId,
      messageId: questionId,
      requestMode: 'retry',
    };
    for (const attempt of [
      { conversationId },
      retry,
      { ...retry, requestMode: 'edit' },
    ]) {
      expect((await send(second.cookie, attempt))[0].type).toBe('error');
    }
    expect(generate).toHaveBeenCalledTimes(1);
    await api(second.cookie, path, undefined, 404);
    await api(second.cookie, path, undefined, 404, 'DELETE');
    expect((await api(second.cookie, 'advisor/conversations')).data).toEqual(
      []
    );
    answer = '';
    expect((await send(first.cookie, retry)).at(-2).type).toBe('error');
    expect((await read()).messages).toEqual(initial.messages);

    answer = 'Try a small project.';
    await send(first.cookie, retry);
    const updated = await read();
    expect(updated.messages).toHaveLength(2);
    expect(updated.messages[1].content).toBe(answer);
    expect(generate.mock.calls.at(-1)?.[1]).toEqual([
      { role: 'user', content: message },
    ]);

    const next = (
      await send(first.cookie, { conversationId, message: 'What next?' })
    )[0];
    expect((await read()).messages).toHaveLength(4);
    expect((await send(first.cookie, retry))[0].type).toBe('error');
    expect((await read()).messages).toHaveLength(4);
    const revised = 'Which skill comes next?';
    await send(first.cookie, {
      ...retry,
      messageId: next.questionId,
      requestMode: 'edit',
      message: revised,
    });
    expect((await read()).messages[2].content).toBe(revised);
    expect((await read()).messages).toHaveLength(4);
    expect(generate.mock.calls.at(-1)?.[0]).not.toContain(first.id);
    expect(generate.mock.calls.at(-1)?.[1].at(-1)?.content).toBe(revised);
  } finally {
    generate.mockRestore();
    process.env.CLOUDFLARE_ACCOUNT_ID = '';
    process.env.CLOUDFLARE_API_TOKEN = '';
  }
  expect((await api(first.cookie, 'advisor/conversations')).data[0].title).toBe(
    message
  );
});

// Run this last, against the same isolated database. The browser uses real
// sessions, the Vite client, the API and MongoDB, with no intercepted requests.
if (process.env.AICA_TEST_BROWSER === '1') {
  test('a learner can sign up, save matches and return on a shared device', async () => {
    const browser = Bun.spawn(['node', 'e2e/local.mjs'], {
      cwd: new URL('../../client/', import.meta.url).pathname,
      env: {
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        CHROMIUM_PATH: process.env.CHROMIUM_PATH,
        AICA_SCREENSHOTS: process.env.AICA_SCREENSHOTS,
        VITE_API_URL: base,
        CLIENT_URL: origin,
      },
      stdout: 'inherit',
      stderr: 'inherit',
    });
    expect(await browser.exited).toBe(0);
  }, 180000);
}
