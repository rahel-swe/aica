import { test, expect } from 'bun:test';
import {
  coverage,
  toggleStop,
  rate,
  readNotebook,
  roles,
} from '../src/trials/model';
import cases from '../src/trials/cases.json';
import en from '../../server/src/data/pathway-domain/pathways-en.json';
import ps from '../../server/src/data/pathway-domain/pathways-ps.json';
import fa from '../../server/src/data/pathway-domain/pathways-fa.json';

test('each work sample opens a real pathway in every language', () => {
  for (const catalog of [en, ps, fa])
    for (const role of roles) {
      expect(catalog.some((path) => path.slug === cases[role].slug)).toBe(true);
    }
});

test('a larger completion count does not imply a higher rate', () => {
  const [a, b, c] = cases.analysis.courses;
  expect(a.finished).toBeGreaterThan(b.finished);
  expect([rate(a), rate(b), rate(c)]).toEqual([0.6, 0.8, 0.7]);
});

test('stops cover neighbors once, respect boundaries and can be moved', () => {
  expect(coverage([])).toBe(0);
  expect(coverage([0, 1])).toBe(62);
  expect(coverage([1, 5])).toBeGreaterThanOrEqual(cases.planning.target);
  expect(coverage([0, 7])).toBeLessThan(cases.planning.target);
  expect(toggleStop([1, 2], 4)).toEqual([1, 2]);
  expect(toggleStop(toggleStop([1, 2], 2), 5)).toEqual([1, 5]);
});

test('notebook tolerates damaged storage and drops unknown entries', () => {
  expect(readNotebook(null)).toEqual({});
  expect(readNotebook('invalid')).toEqual({});
  expect(
    readNotebook('{"design":"more","analysis":true,"other":"pass"}')
  ).toEqual({ design: 'more' });
});
