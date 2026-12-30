import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { streamAdvisorChat } from '@/services/advisor-service';
import { useAdvisorStore } from '@/stores/advisor-store';
import { advisorKeys } from '@/queries/advisor-query';
import type { AdvisorChatRequest } from '@contracts/shared/types/advisor-types';

export function useAdvisorStream() {
  const queryClient = useQueryClient();

  const send = useCallback(
    (message: string, retryId?: string) => {
      const store = useAdvisorStore.getState();
      if (store.streaming) return;
      if (!retryId) store.appendUserMessage(message);
      const controller = store.beginStream(retryId);
      const request: AdvisorChatRequest = {
        message,
        conversationId: store.activeConversationId ?? undefined,
        requestMode: retryId ? 'retry' : 'new',
        responseMode: store.responseMode,
        messageId: retryId ?? null,
      };

      streamAdvisorChat(
        request,
        {
          onStart: (conversationId, messageId, questionId) => {
            useAdvisorStore
              .getState()
              .attachStreamMeta(conversationId, messageId, questionId);
          },

          // ← surface "searching" state to the streaming bubble
          onSearching: (query) =>
            useAdvisorStore.getState().setSearchingQuery(query),

          onDelta: (content) => useAdvisorStore.getState().pushDelta(content),

          // commit resources before metadata
          onResources: (items) =>
            useAdvisorStore.getState().applyResources(items),

          onMetadata: (meta) => useAdvisorStore.getState().applyMetadata(meta),

          onDone: () => {
            useAdvisorStore.getState().commitStream();
            queryClient.invalidateQueries({
              queryKey: advisorKeys.conversations(),
            });
          },

          onError: (errorMessage) => {
            useAdvisorStore.getState().failStream(errorMessage);
            queryClient.invalidateQueries({
              queryKey: advisorKeys.conversations(),
            });
          },
        },
        controller.signal
      );
    },
    [queryClient]
  );

  const abort = useCallback(() => {
    useAdvisorStore.getState().cancelStream();
  }, []);

  const isStreaming = useAdvisorStore((s) => s.streaming !== null);

  return { send, abort, isStreaming };
}
