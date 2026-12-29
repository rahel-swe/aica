import type { PathwayDurationProfile } from '@contracts/shared/types/pathway-domain-types';

export function comparisonPair<T extends { id: string }>(
  choices: T[],
  selected: string[]
): [T, T] | null {
  const right = choices.find((item) => item.id === selected[1]);
  const left =
    choices.find((item) => item.id === selected[0]) ??
    choices.find((item) => item.id !== right?.id);
  const other =
    right && right.id !== left?.id
      ? right
      : choices.find((item) => item.id !== left?.id);
  return left && other ? [left, other] : null;
}

export function durationEstimate(
  profile: Partial<PathwayDurationProfile>,
  locale: string
) {
  const {
    estimatedMonthsMin,
    estimatedMonthsMax,
    estimatedYearsMin,
    estimatedYearsMax,
  } = profile;
  const months = estimatedMonthsMin != null && estimatedMonthsMax != null;
  const min = months ? estimatedMonthsMin : estimatedYearsMin;
  const max = months ? estimatedMonthsMax : estimatedYearsMax;
  if (min == null || max == null || min > max) return null;
  // Some browsers fall back to English units in Pashto. Words also keep
  // the range unambiguous in right-to-left layouts.
  if (locale === 'ps' || locale === 'fa') {
    const { format } = new Intl.NumberFormat(locale, {
      numberingSystem: 'arabext',
    });
    if (locale === 'fa') {
      const range =
        min === max ? format(min) : `${format(min)} تا ${format(max)}`;
      return `${range} ${months ? 'ماه' : 'سال'}`;
    }
    if (min !== max) {
      return `له ${format(min)} تر ${format(max)} ${months ? 'میاشتو' : 'کلونو'} پورې`;
    }
    const unit = months
      ? min === 1
        ? 'میاشت'
        : 'میاشتې'
      : min === 1
        ? 'کال'
        : 'کاله';
    return `${format(min)} ${unit}`;
  }
  const format = new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: months ? 'month' : 'year',
    unitDisplay: 'long',
  });
  if (min === max) return format.format(min);
  return 'formatRange' in format && typeof format.formatRange === 'function'
    ? (format.formatRange(min, max) as string)
    : `${format.format(min)} – ${format.format(max)}`;
}
