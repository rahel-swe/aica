import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  getSavedIds,
  getSavedPathways,
  setPathwaySaved,
} from '@/services/saved-resource-service';
import { authClient } from '@/lib/auth-client';
import { getLocale } from '@/paraglide/runtime';

function useUserId() {
  return authClient.useSession().data?.user.id;
}

export function useSavedIds() {
  const userId = useUserId();
  return useQuery({
    queryKey: ['saved-ids', userId],
    queryFn: getSavedIds,
    enabled: !!userId,
    select: (ids) => new Set(ids),
  });
}

export function useSavedPathwaysQuery() {
  const userId = useUserId();
  return useInfiniteQuery({
    queryKey: ['saved-pathways', userId, getLocale()],
    enabled: !!userId,
    queryFn: ({ pageParam }) => getSavedPathways(pageParam),
    getNextPageParam: (lastPage) => lastPage.data.nextCursor,
    initialPageParam: null as string | null,
  });
}

export function useBookmark(pathwayId: string) {
  const userId = useUserId();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (saved: boolean) => setPathwaySaved(pathwayId, saved),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['saved-ids', userId] }),
        client.invalidateQueries({ queryKey: ['saved-pathways', userId] }),
      ]);
    },
  });
}
