import { Link } from 'react-router-dom';
import { Bookmark, Plus } from 'lucide-react';
import PathwayListCard from '@/components/cards/pathway-list-card';
import PathwayComparison from '@/components/pathway-comparison';
import SpinnerBars from '@/components/shadcn-space/spinner/spinner-06';
import { Button } from '@/components/ui/button';
import { m } from '@/paraglide/messages';
import { useSavedPathwaysQuery } from '@/queries/saved-resource-query';

export default function SavedPathwaysPage() {
  const query = useSavedPathwaysQuery();
  const choices = query.data?.pages.flatMap((page) => page.data.items) ?? [];
  return (
    <div className="h-full overflow-y-auto px-4 pt-20 pb-28 md:py-8 md:pe-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">
              {m.saved_pathways_title()}
            </h1>
            {choices.length > 0 && (
              <p className="mt-2 text-muted-foreground">
                {choices.length === 1 ? m.compare_more() : m.compare_intro()}
              </p>
            )}
          </div>
          <Link
            className="inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium hover:bg-muted"
            to="/app/explore"
          >
            <Plus aria-hidden className="size-4" />
            {m.saved_pathways_explore_cta()}
          </Link>
        </div>
        {query.isPending && <SpinnerBars />}
        {query.isSuccess && !choices.length && (
          <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed px-4 py-16 text-center">
            <Bookmark className="size-10" aria-hidden />
            <p>{m.saved_pathways_empty()}</p>
          </div>
        )}
        {choices.length >= 2 && <PathwayComparison choices={choices} />}
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {choices.map((pathway) => (
            <PathwayListCard key={pathway.id} pathway={pathway} isSaved />
          ))}
        </div>
        {query.isError && (
          <div role="alert" className="text-center">
            {m.error_page_message()}{' '}
            <Button
              variant="outline"
              onClick={() =>
                query.isFetchNextPageError
                  ? query.fetchNextPage()
                  : query.refetch()
              }
            >
              {m.error_page_retry()}
            </Button>
          </div>
        )}
        {query.hasNextPage && !query.isError && (
          <div className="text-center">
            <Button
              variant="outline"
              disabled={query.isFetchingNextPage}
              onClick={() => query.fetchNextPage()}
            >
              {query.isFetchingNextPage
                ? m.common_loading()
                : m.explore_load_more()}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
