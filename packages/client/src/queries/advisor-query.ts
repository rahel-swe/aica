import { profileKeys } from './profile-query';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  listConversations,
  deleteConversation,
} from '@/services/advisor-service';
import { useAdvisorStore } from '@/stores/advisor-store';

// ─── Query keys ────────────────────────────────────────────────────────────────

export const advisorKeys = {
  all: ['advisor'] as const,
  conversations: () => [...advisorKeys.all, 'conversations'] as const,
};

// ─── Conversation list ─────────────────────────────────────────────────────────

export const useConversationsQuery = () =>
  useQuery({
    queryKey: advisorKeys.conversations(),
    queryFn: listConversations,
    staleTime: 30_000,
  });

// ─── Delete conversation ───────────────────────────────────────────────────────

export const useDeleteConversationMutation = () => {
  const queryClient = useQueryClient();
  const { activeConversationId, startNewConversation } = useAdvisorStore();

  return useMutation({
    mutationFn: deleteConversation,
    onSuccess: (_, deletedId) => {
      queryClient.invalidateQueries({ queryKey: profileKeys.me() });
      // If the deleted conversation was active, reset to empty state
      if (deletedId === activeConversationId) {
        startNewConversation();
      }
      queryClient.invalidateQueries({ queryKey: advisorKeys.conversations() });
    },
  });
};
