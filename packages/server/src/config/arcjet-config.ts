import arcjet, { detectBot, shield, tokenBucket } from '@arcjet/bun';

if (!Bun.env.ARCJET_KEY?.trim())
  throw new Error('ARCJET_KEY is required in production.');

const aj = arcjet({
  key: Bun.env.ARCJET_KEY,
  rules: [
    shield({ mode: 'LIVE' }),
    detectBot({
      mode: 'LIVE',
      allow: ['CATEGORY:SEARCH_ENGINE'],
    }),
    tokenBucket({
      mode: 'LIVE',
      refillRate: 5, // Refill 5 tokens per interval
      interval: 10, // Refill every 10 seconds
      capacity: 10, // Bucket capacity of 10 tokens
    }),
  ],
});

export default aj;
