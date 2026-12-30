import { useEffect, useRef, type ReactNode } from 'react';
import { useAdvisorStore } from '@/stores/advisor-store';
import {
  AdvisorMessageBubble,
  StreamingBubble,
} from './advisor-message-bubble';

type AdvisorChatThreadProps = {
  onSend?: (message: string, retryId?: string) => void;
  empty: ReactNode;
};

export function AdvisorChatThread({ onSend, empty }: AdvisorChatThreadProps) {
  const { messages, streaming, error } = useAdvisorStore();
  const bottomRef = useRef<HTMLDivElement>(null);
  const isStreaming = streaming !== null;
  const lastQuestion =
    messages.length - (messages.at(-1)?.role === 'assistant' ? 2 : 1);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messages.length, isStreaming, error]);

  return (
    <div
      role="log"
      className="min-h-0 flex-1 space-y-5 overflow-y-auto py-3 [overflow-wrap:anywhere]"
    >
      {!messages.length && !streaming && !error && empty}
      {messages.map((message, i) => (
        <AdvisorMessageBubble
          key={message.id ?? i}
          message={message}
          onFollowUp={onSend}
          onRetry={
            onSend && message.id && i === lastQuestion
              ? () => onSend(message.content, message.id)
              : undefined
          }
        />
      ))}
      {streaming && (
        <StreamingBubble
          content={streaming.content}
          searchingQuery={streaming.searchingQuery}
          resources={streaming.resources}
        />
      )}
      {error && (
        <p
          role="alert"
          className="rounded-2xl border border-destructive/30 p-4 text-destructive"
        >
          {error}
        </p>
      )}
      {(streaming || messages.length > 0) && <div ref={bottomRef} />}
    </div>
  );
}
