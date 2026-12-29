import { useState, type ReactNode } from 'react';
import { ArrowRight, ChevronDown, Scale, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { PathwayListView } from '@contracts/shared/types/pathway-domain-types';
import { comparisonPair, durationEstimate } from '@/lib/pathway-comparison';
import { getLocale } from '@/paraglide/runtime';
import { m } from '@/paraglide/messages';

const degrees = {
  required: m.compare_required,
  optional: m.compare_optional,
  preferred: m.compare_preferred,
  not_required: m.compare_not_required,
};

export default function PathwayComparison({
  choices,
}: {
  choices: PathwayListView[];
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const pair = comparisonPair(choices, selected);
  if (!pair) return null;
  const rows: [string, (item: PathwayListView) => ReactNode][] = [
    [
      m.compare_duration(),
      (item) =>
        durationEstimate(item.durationProfile, getLocale()) ??
        m.compare_unknown(),
    ],
    [
      m.compare_window(),
      (item) => item.roadmapWindowLabel || m.compare_missing(),
    ],
    [
      m.compare_degree(),
      (item) => degrees[item.durationProfile.degreeRequirement](),
    ],
    [
      m.compare_license(),
      (item) =>
        item.durationProfile.requiresLicense
          ? m.compare_required()
          : m.compare_none(),
    ],
    [
      m.compare_skills(),
      (item) =>
        item.keySkills.length ? (
          <ul className="list-disc space-y-1 ps-4 font-normal">
            {item.keySkills.slice(0, 2).map((skill) => (
              <li key={skill}>{skill}</li>
            ))}
          </ul>
        ) : (
          m.compare_missing()
        ),
    ],
  ];
  return (
    <details className="rounded-3xl border bg-card" open>
      <summary className="cursor-pointer rounded-3xl px-5 py-4 font-semibold">
        <Scale aria-hidden className="mx-2 inline size-5" />
        {m.compare_title()}
      </summary>
      <div className="grid grid-cols-2 gap-3 px-4 pb-5 sm:gap-6 sm:px-6">
        {pair.map((item, index) => (
          <label key={index} className="min-w-0 text-sm">
            <span className="text-muted-foreground">
              {index === 0 ? m.compare_first() : m.compare_second()}
            </span>
            <span className="relative mt-2 flex min-h-11 items-center justify-between gap-1 rounded-xl border bg-background px-2 py-2 font-medium focus-within:outline-2 focus-within:outline-offset-2">
              <span aria-hidden className="[overflow-wrap:anywhere]">
                {item.title}
              </span>
              <ChevronDown aria-hidden className="size-4 shrink-0" />
              <select
                className="absolute inset-0 size-full cursor-pointer opacity-0"
                value={item.id}
                onChange={(event) =>
                  setSelected(
                    pair.map((choice, i) =>
                      i === index ? event.target.value : choice.id
                    )
                  )
                }
              >
                {choices.map((choice) => (
                  <option
                    key={choice.id}
                    value={choice.id}
                    disabled={choice.id === pair[1 - index].id}
                  >
                    {choice.title}
                  </option>
                ))}
              </select>
            </span>
          </label>
        ))}
      </div>
      <dl className="text-sm">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="grid grid-cols-2 gap-x-3 gap-y-1 border-t px-4 py-3 sm:gap-x-6 sm:px-6"
          >
            <dt className="col-span-2 text-muted-foreground">{label}</dt>
            {pair.map((item) => (
              <dd
                key={item.id}
                className="font-medium [overflow-wrap:anywhere]"
              >
                <span className="sr-only">{item.title} — </span>
                {value(item)}
              </dd>
            ))}
          </div>
        ))}
      </dl>
      {pair.some(
        (item) =>
          item.durationProfile.localRulesRequired ||
          item.durationProfile.requiresLicense
      ) && (
        <p className="flex items-start gap-2 bg-muted px-4 py-3 text-sm sm:px-6">
          <ShieldAlert className="size-5 shrink-0" aria-hidden />
          {m.compare_local()}
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 border-t px-4 py-4 sm:gap-6 sm:px-6">
        {pair.map((item) => (
          <Link
            key={item.id}
            className="flex min-h-11 items-center justify-between gap-2 rounded-xl bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:underline [overflow-wrap:anywhere]"
            to={`/app/pathways/${item.slug}`}
          >
            <span>
              <span className="sr-only">{m.compare_details()} — </span>
              {item.title}
            </span>
            <ArrowRight
              aria-hidden
              className="size-4 shrink-0 rtl:rotate-180"
            />
          </Link>
        ))}
      </div>
    </details>
  );
}
