import { Link } from 'react-router-dom';
import { ArrowRight, Bookmark, NotebookPen } from 'lucide-react';
import { useDashboardQuery } from '@/queries/dashboard-query';
import { DashboardErrorState } from '@/components/dashboard/dashboard-error-state';
import { DashboardSkeleton } from '@/components/dashboard/dashboard-skeleton';
import { DASHBOARD_NEXT_ACTION_DATA } from '@/constants/dashboard-data';
import { m } from '@/paraglide/messages';
import { trialCopy } from '@/trials/copy';
import { TrialCards } from '@/trials/cards';
import { useNotebook } from '@/trials/notebook';

export default function DashboardPage() {
  const { data, isPending, refetch } = useDashboardQuery();
  const { notes } = useNotebook();
  const t = trialCopy();
  if (isPending) return <DashboardSkeleton />;
  const dashboard = data?.data;
  if (!dashboard) return <DashboardErrorState onRetry={refetch} />;
  const { profile, roadmap, nextActionType } = dashboard;
  const action = DASHBOARD_NEXT_ACTION_DATA[nextActionType];
  const step = roadmap.nextStep;
  return (
    <div className="h-full overflow-y-auto px-4 pb-28 pt-20 md:py-8 md:pe-8">
      <div className="lab desk">
        <h1>{m.dashboard_welcome_heading({ name: profile.name ?? '' })}</h1>
        <section className="today">
          <div>
            <h2>{step?.title ?? action.title}</h2>
            {roadmap.hasRoadmap ? (
              <div className="planProgress">
                <span>{roadmap.title}</span>
                <progress
                  aria-label={m.roadmap_progress_title()}
                  value={roadmap.progressPercent}
                  max={100}
                />
                <span>
                  {m.dashboard_insights_steps_completed({
                    completed: roadmap.completedSteps,
                    total: roadmap.totalSteps,
                  })}{' '}
                  · {Math.round(roadmap.progressPercent)}%
                </span>
                {step?.estimatedTime && <strong>{step.estimatedTime}</strong>}
              </div>
            ) : (
              <p>{action.description}</p>
            )}
            <Link className="pill primaryAction" to={action.href}>
              {action.ctaLabel}
              <ArrowRight size={18} className="rtl:rotate-180" />
            </Link>
          </div>
          <img src="/scout.svg" alt="" width={248} height={184} />
        </section>
        <div className="labActions">
          <Link to="/app/saved-pathways">
            <Bookmark size={19} />
            {m.nav_saved_pathways()}
          </Link>
          <Link to="/notebook">
            <NotebookPen size={19} />
            {t.book}
          </Link>
          {dashboard.recommendation.hasRecommendations && (
            <Link to="/pathway-recommendations">
              {m.dashboard_next_action_review_recommendations_cta()}
            </Link>
          )}
        </div>
        <h2>{t.trials}</h2>
        <TrialCards notes={notes} />
      </div>
    </div>
  );
}
