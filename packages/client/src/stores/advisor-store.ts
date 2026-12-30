import { create } from 'zustand';
import type {
  AdvisorChatMessage,
  AdvisorResponseMode,
  SearchResult,
} from '@contracts/shared/types/advisor-types';
import type { AdvisorStreamMetadata } from '@/services/advisor-service';
import { generateTempId } from '@/lib/temp-id-generator';

// ─── Types

export type StreamingState = {
  controller: AbortController;
  retryId?: string;
  content: string;
  messageId: string | null;
  conversationId: string | null;
  searchingQuery: string | null; // ← set while Tavily search is running
  resources: SearchResult[]; // ← populated after search completes
  metadata: AdvisorStreamMetadata | null;
};

export type AdvisorStoreMessage = Omit<AdvisorChatMessage, 'id'> &
  Partial<Pick<AdvisorChatMessage, 'id'>>;

type AdvisorStoreState = {
  activeConversationId: string | null;
  activeConversationTitle: string | null;
  messages: AdvisorStoreMessage[];
  streaming: StreamingState | null;
  error: string | null;
  responseMode: AdvisorResponseMode; // ← user-selected, persisted across messages

  startNewConversation: () => void;
  loadConversation: (
    id: string,
    title: string,
    messages: AdvisorStoreMessage[]
  ) => void;
  appendUserMessage: (content: string) => void;
  setResponseMode: (mode: AdvisorResponseMode) => void;

  // Stream state machine
  beginStream: (retryId?: string) => AbortController;
  attachStreamMeta: (
    conversationId: string,
    messageId: string,
    questionId?: string
  ) => void;

  setSearchingQuery: (query: string) => void;
  pushDelta: (delta: string) => void;
  applyResources: (items: SearchResult[]) => void;
  applyMetadata: (meta: AdvisorStreamMetadata) => void;
  commitStream: () => void;
  failStream: (error: string) => void;
  cancelStream: () => void;
};

// ─── Store

export const useAdvisorStore = create<AdvisorStoreState>((set, get) => ({
  activeConversationId: null,
  activeConversationTitle: null,
  messages: [],
  streaming: null,
  error: null,
  responseMode: 'focused',
  startNewConversation: () => {
    get().cancelStream();
    set({
      activeConversationId: null,
      activeConversationTitle: null,
      messages: [],
      error: null,
    });
  },

  loadConversation: (id, title, messages) => {
    get().cancelStream();
    set({
      activeConversationId: id,
      activeConversationTitle: title,
      error: null,
      messages: messages.map((m) => ({
        ...m,
        createdAt: new Date(m.createdAt),
      })),
    });
  },

  appendUserMessage: (content) =>
    set((s) => ({
      messages: [
        ...s.messages,
        {
          role: 'user',
          content,
          actions: [],
          followUps: [],
          cautions: [],
          contextUsed: [],
          resources: [],
          createdAt: new Date(),
        } satisfies AdvisorStoreMessage,
      ],
    })),

  setResponseMode: (mode) => set({ responseMode: mode }),

  beginStream: (retryId) => {
    get().streaming?.controller.abort();
    const controller = new AbortController();
    set({
      error: null,
      streaming: {
        controller,
        retryId,
        content: '',
        searchingQuery: null,
        resources: [],
        metadata: null,
        conversationId: null,
        messageId: null,
      },
    });
    return controller;
  },

  attachStreamMeta: (conversationId, messageId, questionId) =>
    set((state) => ({
      messages:
        questionId && state.messages.at(-1)?.role === 'user'
          ? state.messages.map((msg, i) =>
              i === state.messages.length - 1 ? { ...msg, id: questionId } : msg
            )
          : state.messages,
      activeConversationId: state.activeConversationId ?? conversationId,
      streaming: state.streaming
        ? { ...state.streaming, conversationId, messageId }
        : state.streaming,
    })),

  setSearchingQuery: (query) =>
    set((s) => ({
      streaming: s.streaming
        ? { ...s.streaming, searchingQuery: query }
        : s.streaming,
    })),

  pushDelta: (delta) =>
    set((s) => ({
      streaming: s.streaming
        ? {
            ...s.streaming,
            content: s.streaming.content + delta,
            searchingQuery: null, // search is done once text starts arriving
          }
        : s.streaming,
    })),

  applyResources: (items) =>
    set((s) => ({
      streaming: s.streaming
        ? { ...s.streaming, resources: items }
        : s.streaming,
    })),

  applyMetadata: (meta) =>
    set((s) => ({
      streaming: s.streaming ? { ...s.streaming, metadata: meta } : s.streaming,
    })),

  commitStream: () => {
    const { streaming, messages } = get();

    if (!streaming || !streaming.content) {
      set({ streaming: null });

      return;
    }

    if (!streaming.messageId || !streaming.conversationId) {
      console.error(
        'commitStream: missing IDs - backend "start" event never arrived'
      );
    }

    const assistantMessage: AdvisorStoreMessage = {
      id: streaming.messageId ?? generateTempId(),
      role: 'assistant',
      content: streaming.content,
      actions: streaming.metadata?.actions ?? [],
      followUps: streaming.metadata?.followUps ?? [],
      cautions: streaming.metadata?.cautions ?? [],
      contextUsed: streaming.metadata?.contextUsed ?? [],
      resources: streaming.resources,
      createdAt: new Date(),
    };

    const retryIndex = streaming.retryId
      ? messages.findIndex((m) => m.id === streaming.retryId)
      : -1;
    const beforeReply =
      retryIndex < 0 ? messages : messages.slice(0, retryIndex + 1);
    set({ messages: [...beforeReply, assistantMessage], streaming: null });
  },

  failStream: (error) => {
    const controller = get().streaming?.controller;
    const stream = get().streaming;
    if (stream?.content && !stream.retryId) get().commitStream();
    controller?.abort();
    set({ streaming: null, error });
  },

  cancelStream: () => {
    get().streaming?.controller.abort();
    set({ streaming: null });
  },
}));
