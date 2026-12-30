import { durationEstimate } from '@/lib/pathway-comparison';
import { getLocale } from '@/paraglide/runtime';
import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { m } from '@/paraglide/messages';
import SaveCareerButton from '@/components/save-career-button';
import type { PathwayListView } from '@contracts/shared/types/pathway-domain-types';

type Props = {
  pathway: PathwayListView;
  isSaved: boolean | undefined;
};

export default function PathwayListCard({ pathway, isSaved }: Props) {
  const types = {
    study: m.pathway_type_study,
    career: m.pathway_type_career,
    hybrid: m.pathway_type_hybrid,
  };
  return (
    <Card className="relative transition-shadow hover:ring-foreground/20">
      <CardContent className="flex flex-1 flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-36 flex-1 space-y-2 break-words">
            <p className="text-sm text-muted-foreground">
              {types[pathway.type]()}
            </p>
            <h2 className="text-xl font-semibold leading-tight">
              <Link
                className="after:absolute after:inset-0 hover:underline"
                to={`/app/pathways/${pathway.slug}`}
              >
                {pathway.title}
              </Link>
            </h2>
          </div>
          <SaveCareerButton
            id={pathway.id}
            title={pathway.title}
            saved={isSaved}
          />
        </div>
        <p className="line-clamp-3 leading-6 text-muted-foreground">
          {pathway.summary}
        </p>
        {pathway.taxonomyNodes?.length > 0 && (
          <p className="text-sm font-medium">{pathway.taxonomyNodes[0].name}</p>
        )}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-sm">
          {durationEstimate(pathway.durationProfile, getLocale()) ??
            m.compare_unknown()}
          {pathway.durationProfile.requiresLicense && (
            <span className="flex items-center gap-2">
              <ShieldAlert className="size-4" aria-hidden />
              {m.pathway_detail_license_required_label()}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
