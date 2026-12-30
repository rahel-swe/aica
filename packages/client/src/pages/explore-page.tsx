import ErrorState from '@/components/error-state';
import { useEffect, useState } from 'react';

import PathwayListCard from '@/components/cards/pathway-list-card';
import Loading from '@/components/loading';
import { Input } from '@/components/ui/input';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { Button } from '@/components/ui/button';

import { usePathwaysQuery } from '@/queries/pathway-query';
import { usePathwaysStore } from '@/stores/pathways-store';
import { useSavedIds } from '@/queries/saved-resource-query';
import { m } from '@/paraglide/messages';

export default function ExplorePage() {
  const { search, type, setSearch, setType } = usePathwaysStore();

  const bookmarks = useSavedIds();

  const [inputValue, setInputValue] = useState(search);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(inputValue);
    }, 400);

    return () => clearTimeout(timer);
  }, [inputValue, setSearch]);

  const {
    data,
    isPending,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = usePathwaysQuery();

  if (isError)
    return (
      <ErrorState
        message={m.explore_failed_to_load()}
        onRetry={() => refetch()}
      />
    );

  const pathways = data?.pages.flatMap((page) => page.data.items) ?? [];

  return (
    <div className="appPage">
      <h1 className="text-3xl font-semibold tracking-tight">
        {m.explore_title()}
      </h1>
      {/* SEARCH + FILTER */}
      <div className="flex flex-wrap gap-3 items-center my-4">
        <Input
          placeholder={m.explore_search_placeholder()}
          type="search"
          aria-label={m.explore_search_placeholder()}
          className="h-12 grow basis-72 bg-card"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
        />

        <Select value={type} onValueChange={setType}>
          <SelectTrigger
            aria-label={m.explore_filter_label()}
            className="min-h-12 min-w-40 bg-card"
          >
            <SelectValue placeholder={m.explore_type_placeholder()} />
          </SelectTrigger>

          <SelectContent>
            <SelectItem value="career">{m.pathway_type_career()}</SelectItem>
            <SelectItem value="study">{m.pathway_type_study()}</SelectItem>
            <SelectItem value="hybrid">{m.pathway_type_hybrid()}</SelectItem>
          </SelectContent>
        </Select>

        {(inputValue || type) && (
          <Button
            variant="outline"
            onClick={() => {
              setSearch('');
              setType('');
              setInputValue('');
            }}
          >
            {m.explore_reset_cta()}
          </Button>
        )}
      </div>

      {bookmarks.isError && (
        <p role="alert">
          {m.error_page_message()}{' '}
          <Button variant="outline" onClick={() => bookmarks.refetch()}>
            {m.error_page_retry()}
          </Button>
        </p>
      )}
      {isPending ? (
        <div className="flex justify-center py-20">
          <Loading />
        </div>
      ) : pathways.length === 0 ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          {m.explore_no_results()}
        </div>
      ) : (
        <>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {pathways.map((pathway) => (
              <PathwayListCard
                key={pathway.id}
                pathway={pathway}
                isSaved={bookmarks.data?.has(pathway.id)}
              />
            ))}
          </div>

          {hasNextPage && (
            <div className="flex justify-center mt-6">
              <Button
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
              >
                {isFetchingNextPage
                  ? m.explore_loading_more()
                  : m.explore_load_more()}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
