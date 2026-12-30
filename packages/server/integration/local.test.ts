import { afterAll, beforeAll, expect, test } from 'bun:test';
import { once } from 'node:events';
import type { Server } from 'node:http';
import mongoose from 'mongoose';
import { dashboardApiResponseSchema } from '@contracts/shared/schemas/dashboard-schema';

// A fresh database on loopback only. Never reuse the developer's URI or secrets.
const database = 'aica_test_' + crypto.randomUUID().replaceAll('-', '');
const origin = 'http://localhost:5173';
Object.assign(process.env, {
  NODE_ENV: 'test',
  DB_NAME: database,
  MONGODB_URI: 'mongodb://127.0.0.1:27017/' + database,
  BETTER_AUTH_SECRET: crypto.randomUUID() + crypto.randomUUID(),
  BETTER_AUTH_URL: 'http://localhost:5000',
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

async function api(cookie: string, path: string, body?: object, status = 200) {
  const res = await fetch(base + '/api/' + path, {
    headers: { cookie, origin, 'content-type': 'application/json' },
    method: body ? 'POST' : 'GET',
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
  expect((await api(cookie, 'users/me')).data.aiEnabled).toBe(false);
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
  await api(cookie, 'pathway-assessment/submit', {
    strengths: ['analytical', 'problem_solving'],
    passions: ['tech'],
    subjects: 'math',
    learningPreference: ['practice'],
    workStyle: ['build'],
    workEnvironment: ['remote'],
    collaborationStyle: 'small_team',
    impact: ['create'],
    goals: 'growth',
  });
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
  await recommendationRepository.updateExplanation(
    best.id,
    'Saved advice',
    'test'
  );
  expect((await api(cookie, why)).data.explanation).toBe('Saved advice');
  await api(second.cookie, why, undefined, 404);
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
