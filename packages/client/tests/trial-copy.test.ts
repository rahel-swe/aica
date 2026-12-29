import { expect, test } from 'bun:test';
import en from '../src/trials/en.json';
import fa from '../src/trials/fa.json';
import ps from '../src/trials/ps.json';
import { roles } from '../src/trials/model';

test('each language includes every trial brief, hint, outcome and follow-up', () => {
  for (const copy of [en, fa, ps]) {
    expect(Object.keys(copy).sort()).toEqual(Object.keys(en).sort());
    for (const role of roles) {
      for (const suffix of ['Task', 'Brief', 'Tip', 'Win', 'Next'] as const) {
        expect(copy[`${role}${suffix}`].trim().length).toBeGreaterThan(0);
      }
    }
  }
});
