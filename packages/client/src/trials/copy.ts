import { getLocale } from '@/paraglide/runtime';
import en from './en.json';
import fa from './fa.json';
import ps from './ps.json';

export function trialCopy(): typeof en {
  return { en, fa, ps }[getLocale()];
}
