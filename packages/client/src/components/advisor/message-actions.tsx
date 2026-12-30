import { RefreshCcw } from 'lucide-react';
import CopyTextButton from '../copy-text-button';
import { Button } from '../ui/button';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import type { AdvisorStoreMessage } from '@/stores/advisor-store';

export default function MessageActions({
  message,
  onRetry,
}: {
  message: AdvisorStoreMessage;
  onRetry?: () => void;
}) {
  const text = message.actions.length
    ? [
        message.content,
        m.chat_next(),
        ...message.actions.map((a) => '- ' + a),
      ].join('\n')
    : message.content;
  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <time>{new Date(message.createdAt).toLocaleDateString(getLocale())}</time>
      <CopyTextButton text={text} />
      {onRetry && (
        <Button variant="ghost" className="text-xs" onClick={onRetry}>
          <RefreshCcw />
          {m.chat_retry()}
        </Button>
      )}
    </div>
  );
}
