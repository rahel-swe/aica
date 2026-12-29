import { expect, test } from 'bun:test';
import {
  comparisonPair,
  durationEstimate,
} from '../src/lib/pathway-comparison';

const choices = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

test('comparison keeps the selected order when more results arrive', () => {
  expect(comparisonPair(choices, ['b', 'a'])).toEqual([choices[1], choices[0]]);
});

test('removed choices fall back without duplicating or displacing the remaining choice', () => {
  expect(comparisonPair(choices, ['missing', 'a'])).toEqual([
    choices[1],
    choices[0],
  ]);
  expect(comparisonPair(choices, ['a', 'a'])).toEqual(choices.slice(0, 2));
  expect(comparisonPair(choices.slice(0, 1), [])).toBeNull();
});

test('duration keeps both ends and the original unit', () => {
  expect(
    durationEstimate({ estimatedMonthsMin: 3, estimatedMonthsMax: 9 }, 'en')
  ).toBe('3–9 months');
  expect(
    durationEstimate({ estimatedYearsMin: 1, estimatedYearsMax: 1 }, 'en')
  ).toBe('1 year');
});

test('missing or partial estimates never suggest a fixed duration', () => {
  expect(durationEstimate({}, 'en')).toBeNull();
  expect(durationEstimate({ estimatedYearsMax: 4 }, 'en')).toBeNull();
});

test('RTL duration ranges use local units and unambiguous word order', () => {
  const years = { estimatedYearsMin: 4, estimatedYearsMax: 12 };
  expect(durationEstimate(years, 'ps')).toBe('له ۴ تر ۱۲ کلونو پورې');
  expect(durationEstimate(years, 'fa')).toBe('۴ تا ۱۲ سال');
  expect(
    durationEstimate({ estimatedMonthsMin: 1, estimatedMonthsMax: 1 }, 'ps')
  ).toBe('۱ میاشت');
});
