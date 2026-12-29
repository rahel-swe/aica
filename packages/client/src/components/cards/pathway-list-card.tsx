import { durationEstimate } from '@/lib/pathway-comparison';
import { getLocale } from '@/paraglide/runtime';
import { Bookmark, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { m } from '@/paraglide/messages';
import { useBookmark } from '@/queries/saved-resource-query';
import type { PathwayListView } from '@contracts/shared/types/pathway-domain-types';

type Props = {
  pathway: PathwayListView;
  isSaved: boolean | undefined;
};

export default function PathwayListCard({ pathway, isSaved }: Props) {
  const bookmark = useBookmark(pathway.id);
  const types = {
    study: m.pathway_type_study,
    career: m.pathway_type_career,
    hybrid: m.pathway_type_hybrid,
  };
  const action = isSaved
    ? m.pathway_card_unsave_aria_label()
    : m.pathway_card_save_aria_label();
  return (
    <Card className="relative transition-shadow hover:ring-foreground/20">
      <CardContent className="flex flex-1 flex-col gap-4">
        <div className="flex justify-between gap-3">
          <div className="space-y-2">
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
          <button
            type="button"
            className="relative grid size-11 shrink-0 place-items-center rounded-full bg-muted hover:bg-accent disabled:opacity-50"
            disabled={isSaved === undefined || bookmark.isPending}
            onClick={() => bookmark.mutate(!isSaved)}
            aria-label={`${action} — ${pathway.title}`}
          >
            <Bookmark
              aria-hidden
              className={isSaved ? 'size-5 fill-current' : 'size-5'}
            />
          </button>
        </div>
        {bookmark.isError && <p role="alert">{m.error_page_message()}</p>}
        <p className="line-clamp-3 leading-6 text-muted-foreground">
          {pathway.summary}
        </p>
        {pathway.keySkills.length > 0 && (
          <ul
            aria-label={m.pathway_card_key_skills_label()}
            className="flex flex-wrap gap-2"
          >
            {pathway.keySkills.slice(0, 3).map((skill) => (
              <li key={skill} className="rounded-lg bg-muted px-2 py-1 text-xs">
                {skill}
              </li>
            ))}
          </ul>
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
