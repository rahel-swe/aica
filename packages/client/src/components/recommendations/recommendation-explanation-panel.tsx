import { useState } from 'react';
import type { PathwayRecommendation } from '@contracts/shared/schemas/recommendation-schema';
import { useExplanationQuery } from '@/queries/recommendation-query';
import { PATHWAY_ASSESSMENT_STEPS } from '@/constants/pathway-assessment-steps-data';
import { getLocale } from '@/paraglide/runtime';
import { m } from '@/paraglide/messages';

export default function RecommendationExplanationPanel({
  match,
  aiEnabled,
}: {
  match: PathwayRecommendation;
  aiEnabled: boolean;
}) {
  const [requested, setRequested] = useState(false);
  const query = useExplanationQuery(
    match.id,
    aiEnabled && requested && !match.explanation
  );
  const explanation = match.explanation || query.data?.data.explanation;
  // Stored reasons are English. Show the corresponding profile questions in the learner's language.
  const localized = getLocale() !== 'en';
  const reasons = localized
    ? Object.entries(match.dimensionScores)
        .filter(([, score]) => score >= 0.35)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(
          ([field]) =>
            PATHWAY_ASSESSMENT_STEPS.find((q) => q.fieldName === field)?.title
        )
    : match.reasons;
  if (!reasons.length && !explanation && !aiEnabled) return null;
  return (
    <details className="mt-3">
      <summary className="cursor-pointer py-3 font-medium text-primary">
        {m.match_why()}
      </summary>
      {localized && reasons.length > 0 && <p>{m.match_influence()}</p>}
      <ul className="list-disc ps-5 space-y-1 leading-relaxed">
        {reasons.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
      {explanation ? (
        <p dir="auto" className="mt-3 border-s-2 ps-3">
          {explanation}
        </p>
      ) : (
        aiEnabled && (
          <button
            type="button"
            className="mt-3 underline min-h-11"
            onClick={() =>
              query.isError ? query.refetch() : setRequested(true)
            }
            disabled={query.isFetching}
          >
            {query.isFetching
              ? m.match_explaining()
              : query.isError
                ? m.error_page_retry()
                : m.match_explain()}
          </button>
        )
      )}
    </details>
  );
}
