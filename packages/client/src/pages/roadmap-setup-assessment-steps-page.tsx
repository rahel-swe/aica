import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { roadmapSetupAssessmentFormSchema } from '@contracts/shared/schemas/roadmap-setup-assessment-schema';
import type { RoadmapSetupAssessmentFormValues } from '@contracts/shared/types/roadmap-setup-assessment-types';
import { planQuestions } from '@/constants/roadmap-setup-assessment-data';
import { m } from '@/paraglide/messages';
import { useProfileStatusQuery } from '@/queries/profile-query';
import {
  useRoadmapSetupAssessmentStatusQuery,
  useRoadmapSetupAssessmentSubmitMutation,
} from '@/queries/roadmap-setup-assessment-queries';
import {
  useGenerateRoadmapMutation,
  useRoadmapQuery,
} from '@/queries/roadmap-query';
import { usePathwayDetailQuery } from '@/queries/pathway-query';
import ErrorState from '@/components/error-state';
import SpinnerBars from '@/components/shadcn-space/spinner/spinner-06';

export default function PlanSetup() {
  const profile = useProfileStatusQuery();
  if (profile.isPending) return <SpinnerBars />;
  if (profile.isError) return <ErrorState onRetry={profile.refetch} />;
  if (!profile.data.data.aiEnabled)
    return <Navigate to="/app/roadmap" replace />;
  return <PlanChoices />;
}

function PlanChoices() {
  const [params] = useSearchParams();
  const setup = useRoadmapSetupAssessmentStatusQuery();
  const roadmap = useRoadmapQuery();
  const saved = setup.data?.data;
  const slug =
    params.get('pathway') ||
    saved?.pickedPathwaySlug ||
    roadmap.data?.data?.pathwaySlug;
  const path = usePathwayDetailQuery(slug);
  if (setup.isPending || roadmap.isPending) return <SpinnerBars />;
  if (setup.isError || roadmap.isError)
    return (
      <ErrorState
        onRetry={() => {
          setup.refetch();
          roadmap.refetch();
        }}
      />
    );
  if (!slug || path.isError)
    return <Navigate to="/pathway-recommendations" replace />;
  if (!path.data?.data) return <SpinnerBars />;
  return (
    <PlanForm
      key={slug}
      slug={slug}
      title={path.data.data.title}
      initial={
        saved?.completed && saved.pickedPathwaySlug === slug ? saved : undefined
      }
      replacing={roadmap.data?.data?.pathwaySlug === slug}
    />
  );
}

function PlanForm({
  slug,
  title,
  initial,
  replacing,
}: {
  slug: string;
  title: string;
  initial?: RoadmapSetupAssessmentFormValues;
  replacing: boolean;
}) {
  const [constraints, setConstraints] = useState<string[]>(
    initial?.constraints ?? []
  );
  const [failed, setFailed] = useState(false);
  const save = useRoadmapSetupAssessmentSubmitMutation();
  const generate = useGenerateRoadmapMutation();
  const navigate = useNavigate();
  const busy = save.isPending || generate.isPending;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const parsed = roadmapSetupAssessmentFormSchema.safeParse({
      ...Object.fromEntries(data),
      constraints,
      pickedPathwaySlug: slug,
    });
    if (!parsed.success) {
      setFailed(true);
      return;
    }
    setFailed(false);
    try {
      await save.mutateAsync(parsed.data);
      await generate.mutateAsync();
      navigate('/app/roadmap', { replace: true });
    } catch {
      setFailed(true);
    }
  }
  return (
    <div className="lab desk appPage">
      <Link
        className="returnLink"
        to={replacing ? '/app/roadmap' : '/pathway-recommendations'}
      >
        <ArrowLeft className="rtl:rotate-180" size={18} />
        {replacing ? m.nav_roadmap() : m.nav_recommendations()}
      </Link>
      <div className="profileFlow !pt-4">
        <aside>
          <p>{m.nav_roadmap()}</p>
          <h1>{title}</h1>
        </aside>
        <form onSubmit={submit}>
          {planQuestions.map(({ field, title, options }) => {
            const multiple = field === 'constraints';
            return (
              <fieldset key={field} disabled={busy}>
                <legend>{title}</legend>
                {multiple && <small>{m.plan_optional()}</small>}
                <div className="answers mt-3">
                  {options.map(({ value, label, icon: Icon, description }) => (
                    <label key={value} title={description}>
                      {multiple ? (
                        <input
                          type="checkbox"
                          className="sr-only"
                          name={field}
                          checked={constraints.includes(value)}
                          disabled={
                            !constraints.includes(value) &&
                            constraints.length >= 3
                          }
                          onChange={(event) =>
                            setConstraints(
                              event.target.checked
                                ? [...constraints, value]
                                : constraints.filter((c) => c !== value)
                            )
                          }
                          value={value}
                        />
                      ) : (
                        <input
                          type="radio"
                          className="sr-only"
                          name={field}
                          value={value}
                          required
                          defaultChecked={initial?.[field] === value}
                        />
                      )}
                      <Icon size={17} />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
            );
          })}
          {replacing && (
            <label className="mb-5 flex items-start gap-3">
              <input
                type="checkbox"
                className="mt-1 size-5 shrink-0 accent-primary"
                required
              />
              {m.plan_confirm()}
            </label>
          )}
          {failed && <p role="alert">{m.plan_failure()}</p>}
          <button className="pill primaryAction" type="submit" disabled={busy}>
            {generate.isPending
              ? m.roadmap_empty_state_generating_roadmap()
              : busy
                ? m.common_loading()
                : replacing
                  ? m.plan_replace()
                  : m.plan_build()}
          </button>
        </form>
      </div>
    </div>
  );
}
