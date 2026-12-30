import { expect, test } from 'bun:test';
import { workersAIConfig } from '../src/llm/llm-client';

test('missing, partial and whitespace credentials disable AI', () => {
  for (const settings of [
    {},
    { CLOUDFLARE_ACCOUNT_ID: 'only-account' },
    { CLOUDFLARE_API_TOKEN: 'only-token' },
    { CLOUDFLARE_ACCOUNT_ID: 'id', CLOUDFLARE_API_TOKEN: '  ' },
    { CLOUDFLARE_ACCOUNT_ID: '  ', CLOUDFLARE_API_TOKEN: 'token' },
  ])
    expect(workersAIConfig(settings)).toBeNull();
});

test('a complete credential pair enables Workers AI', () => {
  expect(
    workersAIConfig({
      CLOUDFLARE_ACCOUNT_ID: ' account ',
      CLOUDFLARE_API_TOKEN: ' token ',
    })
  ).toEqual({ accountId: 'account', apiToken: 'token' });
});
