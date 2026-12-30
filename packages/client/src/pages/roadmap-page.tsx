import Students from '@/components/students';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle, ChevronDown, Trash } from 'lucide-react';
import type {
  PathwayRoadmap,
  RoadmapStepStatus,
} from '@contracts/shared/types/roadmap-types';
import ErrorState from '@/components/error-state';
import ActionDialog from '@/components/action-dialog';
import { Button } from '@/components/ui/button';
import Loading from '@/components/loading';
import {
  useRoadmapDeleteMutation,
  useRoadmapQuery,
  useRoadmapStepStatusMutation,
} from '@/queries/roadmap-query';
import { useProfileStatusQuery } from '@/queries/profile-query';
import { m } from '@/paraglide/messages';

export default function RoadmapPage() {
  const query = useRoadmapQuery();
  const profile = useProfileStatusQuery();
  if (profile.isPending || query.isPending) return <Loading />;
  if (profile.isError || query.isError)
    return (
      <ErrorState
        onRetry={() => {
          profile.refetch();
          query.refetch();
        }}
      />
    );
  const { aiEnabled, assessments } = profile.data.data;
  if (query.data.data)
    return (
      <Plan
        key={query.data.data._id}
        plan={query.data.data}
        aiEnabled={aiEnabled}
      />
    );
  const configured = aiEnabled && assessments.roadmapSetupCompleted;
  const title = configured
    ? m.dashboard_next_action_generate_roadmap_title()
    : aiEnabled
      ? m.plan_choose()
      : m.nav_roadmap();
  const help = configured
    ? m.dashboard_next_action_generate_roadmap_description()
    : aiEnabled
      ? m.plan_choose_help()
      : m.plan_unavailable();
  return (
    <div className="appPage max-w-lg space-y-5 text-center">
      <Students className="mx-auto w-60 max-h-[28vh]" />
      <h1 className="text-3xl font-semibold">{title}</h1>
      <p>{help}</p>
      <Button asChild className="min-h-11">
        <Link
          to={
            configured
              ? '/roadmap-setup-assessment'
              : aiEnabled
                ? '/pathway-recommendations'
                : '/app/explore'
          }
        >
          {configured
            ? m.dashboard_next_action_generate_roadmap_cta()
            : aiEnabled
              ? m.nav_recommendations()
              : m.explore_title()}
        </Link>
      </Button>
    </div>
  );
}

const nextStatus: Record<RoadmapStepStatus, RoadmapStepStatus> = {
  pending: 'in_progress',
  in_progress: 'completed',
  completed: 'pending',
};

function Plan({
  plan,
  aiEnabled,
}: {
  plan: PathwayRoadmap;
  aiEnabled: boolean;
}) {
  const update = useRoadmapStepStatusMutation();
  const remove = useRoadmapDeleteMutation();
  const [confirm, setConfirm] = useState(false);
  const [params] = useSearchParams();
  const selected =
    plan.steps.find((s) => s.id === params.get('stepId')) ??
    plan.steps.find((s) => s.status !== 'completed');
  const done = plan.steps.filter((s) => s.status === 'completed').length;
  return (
    <div className="appPage max-w-3xl space-y-8">
      <header className="space-y-3">
        <h1 className="text-4xl font-semibold">{plan.title}</h1>
        <p className="text-muted-foreground">{plan.summary}</p>
        <progress
          aria-label={m.roadmap_progress_title()}
          className="accent-primary w-full"
          value={done}
          max={plan.steps.length || 1}
        />
        <p role="status">
          {m.dashboard_insights_steps_completed({
            completed: done,
            total: plan.steps.length,
          })}
        </p>
      </header>
      {plan.phases.map((phase) => (
        <section key={phase.id} className="space-y-3">
          <h2 className="text-2xl font-semibold">{phase.title}</h2>
          <p className="text-muted-foreground">{phase.objective}</p>
          {plan.steps
            .filter((s) => s.phaseId === phase.id)
            .map((step) => {
              const complete = step.status === 'completed';
              const active = step.status === 'in_progress';
              return (
                <details
                  className="group rounded-2xl border bg-card"
                  key={step.id}
                  open={step.id === selected?.id}
                >
                  <summary className="flex cursor-pointer items-center gap-3 p-4 font-semibold">
                    {complete && (
                      <CheckCircle
                        className="shrink-0 text-primary"
                        size={20}
                      />
                    )}
                    <span className="flex-1">
                      {step.title}
                      <small className="block font-normal text-muted-foreground">
                        {[
                          complete
                            ? m.roadmap_milestone_completed()
                            : active
                              ? m.roadmap_milestone_in_progress()
                              : null,
                          step.estimatedTime,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </small>
                    </span>
                    <ChevronDown className="group-open:rotate-180" size={18} />
                  </summary>
                  <div className="px-4 pb-5 space-y-3">
                    <p>{step.why}</p>
                    {!!step.prerequisites?.length && (
                      <p>
                        {m.plan_before()} — {step.prerequisites.join(' · ')}
                      </p>
                    )}
                    {!!step.resources?.length && (
                      <ul className="list-disc ps-5">
                        {step.resources.map((resource, index) => (
                          <li key={index}>
                            {resource.url &&
                            /^https?:\/\//i.test(resource.url) ? (
                              <a
                                className="text-primary underline"
                                href={resource.url}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {resource.title}
                              </a>
                            ) : (
                              resource.title
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                    {step.evidenceOfCompletion && (
                      <p>
                        {m.plan_evidence()} — {step.evidenceOfCompletion}
                      </p>
                    )}
                    <Button
                      className="min-h-11"
                      variant={complete ? 'outline' : 'default'}
                      disabled={update.isPending}
                      onClick={() =>
                        update.mutate({
                          roadmapId: plan._id,
                          stepId: step.id,
                          stepStatus: nextStatus[step.status],
                        })
                      }
                    >
                      {complete
                        ? m.plan_reset()
                        : active
                          ? m.plan_done()
                          : m.start()}
                    </Button>
                    {update.isError && update.variables?.stepId === step.id && (
                      <p role="alert">{m.error_page_message()}</p>
                    )}
                  </div>
                </details>
              );
            })}
        </section>
      ))}
      <div className="flex flex-wrap gap-4">
        {aiEnabled && (
          <Button asChild variant="outline" className="min-h-11">
            <Link
              to={
                '/roadmap-setup-assessment?pathway=' +
                encodeURIComponent(plan.pathwaySlug)
              }
            >
              {m.plan_edit()}
            </Link>
          </Button>
        )}
        <ActionDialog
          open={confirm}
          setOpen={setConfirm}
          title={m.plan_delete()}
          description={m.plan_delete_prompt()}
          actionLabel={m.plan_delete()}
          actionVariant="destructive"
          isPending={remove.isPending}
          onAction={() =>
            remove.mutate(plan._id, { onSettled: () => setConfirm(false) })
          }
          trigger={
            <Button variant="destructive" className="min-h-11">
              <Trash />
              {m.plan_delete()}
            </Button>
          }
        />
        {remove.isError && <p role="alert">{m.error_page_message()}</p>}
      </div>
    </div>
  );
}
