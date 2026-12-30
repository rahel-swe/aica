import Students from '@/components/students';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { MessageCirclePlus, Trash } from 'lucide-react';
import { AdvisorChatThread } from '@/components/advisor/advisor-chat-thread';
import { AdvisorInput } from '@/components/advisor/advisor-input';
import ActionDialog from '@/components/action-dialog';
import ErrorState from '@/components/error-state';
import { Button } from '@/components/ui/button';
import Loading from '@/components/loading';
import { useAdvisorStream } from '@/hooks/use-advisor-stream';
import { useProfileStatusQuery } from '@/queries/profile-query';
import {
  useConversationsQuery,
  useDeleteConversationMutation,
} from '@/queries/advisor-query';
import { getConversation } from '@/services/advisor-service';
import { useAdvisorStore } from '@/stores/advisor-store';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';

export default function AdvisorPage() {
  const profile = useProfileStatusQuery();
  const history = useConversationsQuery();
  const load = useMutation({ mutationFn: getConversation });
  const remove = useDeleteConversationMutation();
  const [confirm, setConfirm] = useState(false);
  const { send, abort, isStreaming } = useAdvisorStream();
  const { activeConversationId, startNewConversation, loadConversation } =
    useAdvisorStore();
  useEffect(() => () => abort(), [abort]);

  if (profile.isPending || history.isPending) return <Loading />;
  if (profile.isError || history.isError)
    return (
      <ErrorState
        onRetry={() => {
          profile.refetch();
          history.refetch();
        }}
      />
    );
  const enabled = profile.data.data.aiEnabled;
  const busy = load.isPending || remove.isPending || isStreaming;
  const canSend = enabled && !busy;
  const hasHistory = history.data.length > 0;
  return (
    <div className="mx-auto flex h-full w-[92%] max-w-3xl flex-col gap-3 py-4">
      <header className="flex flex-wrap items-center gap-2">
        <h1 className="grow text-2xl font-semibold">{m.advisor_title()}</h1>
        {hasHistory && (
          <select
            className="max-w-full min-h-11 rounded-xl border bg-card px-3 text-sm max-sm:order-last max-sm:w-full sm:max-w-xs"
            aria-label={m.advisor_conversations()}
            disabled={busy}
            value={activeConversationId ?? ''}
            onChange={(event) => {
              remove.reset();
              load.mutate(event.target.value, {
                onSuccess: ({ _id, title, messages }) =>
                  loadConversation(_id, title, messages),
              });
            }}
          >
            <option value="" disabled>
              {m.advisor_conversations()}
            </option>
            {history.data.map((chat) => (
              <option key={chat._id} value={chat._id}>
                {chat.title || chat.lastMessage} ·{' '}
                {new Date(chat.updatedAt).toLocaleDateString(getLocale())}
              </option>
            ))}
          </select>
        )}
        {activeConversationId && (
          <>
            {enabled && (
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => {
                  load.reset();
                  remove.reset();
                  startNewConversation();
                }}
              >
                <MessageCirclePlus />
                {m.advisor_new_chat()}
              </Button>
            )}
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => setConfirm(true)}
            >
              <Trash />
              {m.common_delete()}
            </Button>
            <ActionDialog
              open={confirm}
              setOpen={setConfirm}
              title={m.advisor_delete_conversation_title()}
              description={m.advisor_delete_conversation_description()}
              actionLabel={m.common_delete()}
              actionVariant="destructive"
              isPending={remove.isPending}
              onAction={() =>
                remove.mutate(activeConversationId, {
                  onSettled: () => setConfirm(false),
                })
              }
            />
          </>
        )}
      </header>
      {(remove.isError || load.isError) && (
        <p role="alert">{m.common_error_generic()}</p>
      )}
      {load.isPending && <p role="status">{m.common_loading()}</p>}
      {!enabled && (
        <p className="text-muted-foreground">{m.chat_unavailable()}</p>
      )}
      <AdvisorChatThread
        onSend={canSend ? send : undefined}
        empty={
          <div className="mx-auto flex h-full max-w-sm flex-col items-center justify-center gap-4 text-center">
            <Students className="mx-auto w-60 max-h-[28vh]" />
            {enabled ? (
              <p className="text-2xl font-semibold">
                {m.advisor_chat_placeholder()}
              </p>
            ) : hasHistory ? (
              <p>{m.chat_empty()}</p>
            ) : (
              <Button asChild>
                <Link to="/app/explore">{m.explore_title()}</Link>
              </Button>
            )}
          </div>
        }
      />
      {enabled && (
        <AdvisorInput
          key={load.data?._id}
          onSubmit={send}
          onAbort={abort}
          isStreaming={isStreaming}
          disabled={busy}
        />
      )}
    </div>
  );
}
