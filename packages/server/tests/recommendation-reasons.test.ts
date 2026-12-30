import { expect, test } from 'bun:test';
import { buildReasons } from '../src/utils/recommendation-reasons';
import profiles from '../src/data/pathway-domain/pathway-match-profiles.json';
import type { PathwayMatchProfile } from '@contracts/shared/types/pathway-domain-types';

test('a reason only cites answers that contributed positively to the score', () => {
  const profile = profiles.find(
    (p) => p.pathwaySlug === 'software-development'
  ) as PathwayMatchProfile;
  const reasons = buildReasons(
    {
      strengths: ['analytical'],
      passions: ['sports', 'tech', 'building'],
      subjects: 'math',
      learningPreference: ['practice'],
      workEnvironment: ['remote'],
      workStyle: ['build'],
      collaborationStyle: 'small_team',
      impact: ['create'],
      goals: 'growth',
    },
    profile,
    {
      passions: 0.6,
      strengths: 0,
      subjects: 0,
      learningPreference: 0,
      workEnvironment: 0,
      workStyle: 0,
      collaborationStyle: 0,
      impact: 0,
      goals: 0,
    }
  );
  expect(reasons).toHaveLength(1);
  expect(reasons[0]).toContain('tech');
  expect(reasons[0]).toContain('building');
  expect(reasons[0]).not.toContain('sports');
});
