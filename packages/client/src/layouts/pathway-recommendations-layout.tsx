import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ErrorState from '@/components/error-state';
import RecommendationExplanationPanel from '@/components/recommendations/recommendation-explanation-panel';
import RecommendationsEmptyState from '@/components/recommendations/recommendations-empty-state';
import SpinnerBars from '@/components/shadcn-space/spinner/spinner-06';
import { useProfileStatusQuery } from '@/queries/profile-query';
import { useRecommendationQuery } from '@/queries/recommendation-query';
import { formatSlug } from '@/lib/slug-formatter';
import { m } from '@/paraglide/messages';

export default function PathwayRecommendationsLayout() {
  const profile = useProfileStatusQuery();
  const matches = useRecommendationQuery();
  const [params, setParams] = useSearchParams();
  const [limit, setLimit] = useState(5);
  if (profile.isPending || matches.isPending) return <SpinnerBars />;
  if (!profile.data?.data || !matches.data?.data)
    return (
      <ErrorState
        onRetry={() => {
          profile.refetch();
          matches.refetch();
        }}
      />
    );
  const { aiEnabled, assessments } = profile.data.data;
  const { domains, pathways } = matches.data.data;
  if (!pathways.length)
    return (
      <RecommendationsEmptyState
        pathwayAssessmentCompleted={assessments.pathwayAssessmentCompleted}
      />
    );
  const domain = domains.find((d) => d.domainSlug === params.get('domainSlug'));
  const field = domain?.fields.find(
    (f) => f.fieldSlug === params.get('fieldSlug')
  );
  const choices = pathways.filter(
    (p) =>
      (!domain || domain.domainSlug === p.domainSlug) &&
      (!field || field.fieldSlug === p.fieldSlug)
  );
  const update = (area: string, category?: string) => {
    setParams(
      {
        ...(area && { domainSlug: area }),
        ...(category && { fieldSlug: category }),
      },
      { replace: true }
    );
    setLimit(5);
  };
  return (
    <div className="appPage max-w-3xl space-y-6">
      <div>
        <h1 className="text-4xl font-semibold">{m.nav_recommendations()}</h1>
        <p className="mt-3 max-w-prose leading-relaxed text-muted-foreground">
          {m.match_intro()}
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <select
          className="min-h-11 max-w-full rounded-xl border border-input bg-card px-3"
          aria-label={m.match_all_areas()}
          value={domain?.domainSlug ?? ''}
          onChange={(e) => update(e.target.value)}
        >
          <option value="">{m.match_all_areas()}</option>
          {domains.map((d) => (
            <option value={d.domainSlug} key={d.domainSlug}>
              {d.domainName}
            </option>
          ))}
        </select>
        {domain && (
          <select
            className="min-h-11 max-w-full rounded-xl border border-input bg-card px-3"
            aria-label={m.match_all_fields()}
            value={field?.fieldSlug ?? ''}
            onChange={(e) => update(domain.domainSlug, e.target.value)}
          >
            <option value="">{m.match_all_fields()}</option>
            {domain.fields.map((f) => (
              <option value={f.fieldSlug} key={f.fieldSlug}>
                {f.fieldName}
              </option>
            ))}
          </select>
        )}
      </div>
      <ol className="space-y-4">
        {choices.slice(0, limit).map((item) => {
          const title = item.pathwayName || formatSlug(item.pathwaySlug);
          const detail = '/app/pathways/' + item.pathwaySlug;
          return (
            <li
              key={item.pathwaySlug}
              className="rounded-3xl border bg-card p-5 sm:p-7"
            >
              <div className="flex flex-wrap justify-between gap-x-6 gap-y-2 items-baseline">
                <h2 className="text-2xl font-semibold">
                  <Link
                    to={detail}
                    state={{ fromMatches: true }}
                    className="hover:underline"
                  >
                    {title}
                  </Link>
                </h2>
                <span className="font-medium text-primary tabular-nums">
                  {item.matchPercent}% {m.pathway_recommendations_match_title()}
                </span>
              </div>
              <p className="mt-2 text-muted-foreground leading-relaxed">
                {item.pathwayDescription}
              </p>
              <RecommendationExplanationPanel
                match={item}
                aiEnabled={aiEnabled}
              />
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <Button asChild className="min-h-11">
                  <Link state={{ fromMatches: true }} to={detail}>
                    {m.match_learn()}
                    <ArrowRight className="rtl:rotate-180" />
                  </Link>
                </Button>
                {aiEnabled && (
                  <Link
                    className="font-medium text-sm py-3 underline underline-offset-4"
                    to={
                      '/roadmap-setup-assessment?pathway=' +
                      encodeURIComponent(item.pathwaySlug)
                    }
                  >
                    {m.plan_build()}
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {limit < choices.length && (
        <Button
          className="min-h-11"
          variant="outline"
          onClick={() => setLimit(limit + 5)}
        >
          {m.explore_load_more()}
        </Button>
      )}
    </div>
  );
}
