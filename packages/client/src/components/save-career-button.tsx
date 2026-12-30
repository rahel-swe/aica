import { Bookmark } from 'lucide-react';
import { m } from '@/paraglide/messages';
import { useBookmark } from '@/queries/saved-resource-query';

type Props = { id: string; title: string; saved: boolean | undefined };

export default function SaveCareerButton({ id, title, saved }: Props) {
  const bookmark = useBookmark(id);
  return (
    <div className="relative shrink-0">
      <button
        type="button"
        className="flex min-h-11 items-center gap-2 rounded-full border bg-muted px-3 text-sm font-medium hover:bg-accent disabled:opacity-60"
        disabled={saved === undefined || bookmark.isPending}
        onClick={() => bookmark.mutate(!saved)}
        aria-label={[
          saved ? m.nav_saved_pathways() : m.common_save(),
          title,
          saved && m.saved_pathways_remove(),
        ]
          .filter(Boolean)
          .join(' · ')}
        aria-pressed={saved}
      >
        <Bookmark
          size={17}
          aria-hidden
          className={saved ? 'fill-current' : ''}
        />
        {saved ? m.nav_saved_pathways() : m.common_save()}
      </button>
      {bookmark.isError && (
        <p role="alert" className="max-w-36 text-sm text-destructive">
          {m.error_page_message()}
        </p>
      )}
    </div>
  );
}
