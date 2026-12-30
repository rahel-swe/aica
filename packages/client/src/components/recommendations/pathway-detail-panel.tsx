import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Clock, GraduationCap, Layers } from 'lucide-react';
import type { PathwayDetailView } from '@contracts/shared/types/pathway-domain-types';
import { durationEstimate } from '@/lib/pathway-comparison';
import { getLocale } from '@/paraglide/runtime';
import { m } from '@/paraglide/messages';

const routes = {
  skill_route: m.route_skill,
  portfolio_route: m.route_portfolio,
  vocational_route: m.route_trade,
  certification_route: m.route_certificate,
  degree_route: m.route_degree,
  regulated_degree: m.route_regulated,
  hybrid_route: m.route_hybrid,
};
const degrees = {
  required: m.compare_required,
  preferred: m.compare_preferred,
  optional: m.compare_optional,
  not_required: m.compare_not_required,
};

export default function PathwayDetailPanel({
  detail,
}: {
  detail: PathwayDetailView;
}) {
  const { durationProfile } = detail;
  return (
    <div className="space-y-8">
      {/* Title + summary */}
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight md:text-5xl">
          {detail.title}
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
          {detail.summary}
        </p>
      </div>

      {/* Meta row */}
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Clock className="size-3.5 shrink-0" />
          {durationEstimate(durationProfile, getLocale()) ??
            m.compare_unknown()}
        </span>
        <span className="flex items-center gap-1.5">
          <Layers className="size-3.5 shrink-0" />
          {routes[durationProfile.routeType]()}
        </span>
        <span className="flex items-center gap-1.5">
          <GraduationCap className="size-3.5 shrink-0" />
          {m.compare_degree()} · {degrees[durationProfile.degreeRequirement]()}
        </span>
        {durationProfile.requiresLicense && (
          <Badge variant="outline" className="text-xs font-normal">
            {m.pathway_detail_license_required_label()}
          </Badge>
        )}
      </div>

      {/* Description */}
      {
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground md:text-base">
          {detail.description}
        </p>
      }

      <Separator />

      {/* Key skills */}
      {detail.keySkills.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xl font-semibold">
            {m.pathway_detail_key_skills_label()}
          </h2>
          <ul className="flex flex-col gap-2 list-decimal ps-6">
            {detail.keySkills.map((skill) => (
              <li key={skill} className="text-base leading-relaxed">
                {skill}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Journey phases */}
      {detail.journeyPhases.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">
            {m.pathway_detail_journey_label()} — {detail.roadmapWindowLabel}
          </h2>
          <div className="space-y-0">
            {detail.journeyPhases.map((phase, i) => (
              <div key={phase.name} className="flex gap-4">
                {/* Timeline spine */}
                <div className="flex flex-col items-center">
                  <div className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-foreground text-[10px] font-bold">
                    {i + 1}
                  </div>
                  {i < detail.journeyPhases.length - 1 && (
                    <div
                      className="w-px flex-1 bg-border"
                      style={{ minHeight: '1.5rem' }}
                    />
                  )}
                </div>

                {/* Content */}
                <div className="space-y-0.5 pb-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">{phase.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {phase.duration}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">{phase.focus}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Opportunities */}
      {detail.opportunities.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xl font-semibold">
            {m.pathway_detail_opportunities_label()}
          </h2>
          <ul className="space-y-1.5">
            {detail.opportunities.map((op) => (
              <li
                key={op}
                className="flex items-start gap-2.5 text-sm text-muted-foreground"
              >
                <span className="mt-[7px] size-1 shrink-0 rounded-full bg-muted-foreground" />
                {op}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Verification note */}
      {detail.verificationNote && (
        <p className="border-s-2 border-primary ps-3 text-sm italic text-muted-foreground">
          {detail.verificationNote}
        </p>
      )}
    </div>
  );
}
