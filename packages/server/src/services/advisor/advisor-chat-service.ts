import type { Response } from 'express';
import type {
  AdvisorChatRequest,
  AdvisorChatMessage,
  AdvisorStreamEvent,
  AdvisorToolCall,
  AdvisorContextSource,
  SearchResult,
  AdvisorResponseMode,
} from '@contracts/shared/types/advisor-types';
import { advisorConversationRepository } from '../../repositories/advisor-conversation-repository';
import { advisorContextBuilder } from './advisor-context-builder';
import advisorSystemPromptTemplate from '@/src/llm/prompts/advisor-guidance-prompt.txt';
import { runAdvisorCompletion } from '../../llm/advisor-chat-completion';
import { randomUUID } from 'node:crypto';

const LLM_HISTORY_WINDOW = 20;
const TITLE_MAX_LENGTH = 49; // Keep even double-unit characters within the 100-unit title field.

export class AdvisorChatService {
  private readonly conversations = advisorConversationRepository;

  async chat(
    userId: string,
    request: AdvisorChatRequest,
    res: Response
  ): Promise<void> {
    const controller = new AbortController();
    const onClose = () => {
      if (!res.writableEnded) controller.abort();
    };
    res.once('close', onClose);
    try {
      const conversation = await this.resolveRequest(userId, request);
      controller.signal.throwIfAborted();
      const messages = conversation?.messages ?? [];
      const turn =
        messages.at(-1)?.role === 'assistant'
          ? messages.length - 2
          : messages.length - 1;
      const question = messages[turn];
      if (
        !conversation ||
        question?.role !== 'user' ||
        (request.requestMode !== 'new' &&
          (!request.messageId || question.id !== request.messageId))
      ) {
        this.sendEvent(res, {
          type: 'error',
          message: 'Open the latest conversation and try again.',
        });
        res.end();
        return;
      }
      const conversationId = String(conversation._id);
      const editedQuestion =
        request.requestMode === 'edit' ? request.message : undefined;
      const assistantMessageId = randomUUID();
      this.sendEvent(res, {
        type: 'start',
        conversationId,
        messageId: assistantMessageId,
        questionId: question.id,
      });

      const historyMessages = messages
        .slice(Math.max(0, turn + 1 - LLM_HISTORY_WINDOW), turn + 1)
        .map((m) => ({
          role: m.role,
          content:
            m === question && editedQuestion ? editedQuestion : m.content,
        }));

      const responseMode = request.responseMode ?? 'focused';

      const systemPrompt = this.buildSystemPrompt(
        conversation.contextSnapshot,
        request,
        responseMode
      );

      let fullContent = '';
      let toolCalls: AdvisorToolCall[] = [];
      let searchResults: SearchResult[] = [];

      try {
        const result = await runAdvisorCompletion(
          systemPrompt,
          historyMessages,
          responseMode,
          {
            //  emits SSE event so UI can show "Searching..." before text starts
            onSearching: (query) => {
              this.sendEvent(res, { type: 'searching', query });
            },
            onDelta: (delta) => {
              fullContent += delta;
              this.sendEvent(res, { type: 'delta', content: delta });
            },
          },
          { signal: controller.signal }
        );

        toolCalls = result.toolCalls;
        searchResults = result.searchResults;
      } catch {
        if (controller.signal.aborted) return;
        console.error('[AdvisorService] LLM completion failed');
        this.sendEvent(res, {
          type: 'error',
          message: fullContent
            ? 'The reply was interrupted. Please try again for a complete answer.'
            : 'Advisor is temporarily unavailable. Your context is saved — try again shortly.',
        });
        this.sendEvent(res, { type: 'done' });
        res.end();
        return;
      }

      //  emit resources before metadata so UI can render them together
      if (searchResults.length > 0)
        this.sendEvent(res, { type: 'resources', items: searchResults });

      const { actions, followUps, cautions } =
        this.extractToolResults(toolCalls);
      const contextUsed = this.resolveContextSources(
        conversation.contextSnapshot
      );

      controller.signal.throwIfAborted();
      // Confirm persistence before reporting completion to the client.
      if (!fullContent.trim()) throw new Error('Empty advisor response');
      const saved = await this.conversations.saveReply(
        userId,
        conversationId,
        messages,
        {
          id: assistantMessageId,
          role: 'assistant',
          content: fullContent,
          actions,
          followUps,
          cautions,
          contextUsed,
          resources: searchResults,
          createdAt: new Date(),
        },
        editedQuestion
      );
      if (!saved) throw new Error('Conversation changed before saving');
      controller.signal.throwIfAborted();

      this.sendEvent(res, {
        type: 'metadata',
        actions,
        followUps,
        cautions,
        contextUsed,
      });
      this.sendEvent(res, { type: 'done' });
      res.end();
    } catch {
      if (controller.signal.aborted) return;
      console.error('[AdvisorService] Unable to finish this conversation');
      try {
        this.sendEvent(res, {
          type: 'error',
          message: 'An unexpected error occurred.',
        });
        this.sendEvent(res, { type: 'done' });
        res.end();
      } catch {}
    } finally {
      res.off('close', onClose);
    }
  }

  // ─── Internals

  private async resolveRequest(userId: string, request: AdvisorChatRequest) {
    const { conversationId, requestMode, message } = request;
    if (requestMode !== 'new') {
      return conversationId
        ? this.conversations.findByIdAndUserId(userId, conversationId)
        : null;
    }

    const question: AdvisorChatMessage = {
      id: randomUUID(),
      role: 'user',
      content: message,
      actions: [],
      followUps: [],
      cautions: [],
      contextUsed: [],
      resources: [],
      createdAt: new Date(),
    };
    if (conversationId)
      return this.conversations.appendQuestion(
        userId,
        conversationId,
        question
      );

    const context = await advisorContextBuilder.build(userId, request);
    const created = await this.conversations.create({
      userId,
      title: this.generateTitle(message),
      contextSnapshot: advisorContextBuilder.toSnapshot(context),
      firstMessage: question,
    });
    return created.toObject();
  }

  // ← Mode-aware system prompt: injects a behavioral hint based on responseMode
  private buildSystemPrompt(
    snapshot: Record<string, unknown>,
    request: AdvisorChatRequest,
    mode: AdvisorResponseMode
  ): string {
    const modeHints: Record<AdvisorResponseMode, string> = {
      guided:
        'Provide thorough guidance. Include follow-up questions and actions when genuinely useful.',
      focused:
        'Be concise and direct. Answer the question only — no follow-up suggestions.',
      deep: 'Focus on concrete, actionable next steps. Omit follow-up questions.',
    };

    const stepHint = request.roadmapStep
      ? '\nThe user is asking about a specific roadmap step. Focus guidance on that step.'
      : '';

    return advisorSystemPromptTemplate
      .replace('{{context}}', () =>
        JSON.stringify(advisorContextBuilder.forPrompt(snapshot))
      )
      .replace('{{step_hint}}', stepHint)
      .replace('{{mode_hint}}', modeHints[mode] ?? modeHints.guided);
  }

  private extractToolResults(toolCalls: AdvisorToolCall[]) {
    const actions: string[] = [];
    const followUps: string[] = [];
    const cautions: string[] = [];

    for (const call of toolCalls) {
      switch (call.name) {
        case 'surface_actions':
          actions.push(...call.input.actions);
          break;
        case 'surface_follow_ups':
          followUps.push(...call.input.questions);
          break;
        case 'flag_caution':
          cautions.push(call.input.message);
          break;
      }
    }
    return { actions, followUps, cautions };
  }

  private resolveContextSources(
    snapshot: Record<string, unknown>
  ): AdvisorContextSource[] {
    const sources: AdvisorContextSource[] = [];
    if (snapshot.onboarding) sources.push('onboarding');

    if (
      Array.isArray(snapshot.recommendations) &&
      snapshot.recommendations.length
    )
      sources.push('recommendations');

    if (snapshot.selectedPathway) {
      sources.push('pathway');
      sources.push('pathwayKnowledge');
    }

    if (snapshot.roadmapSetup) sources.push('roadmapSetup');

    if (snapshot.roadmap) sources.push('roadmap');

    return sources;
  }

  private generateTitle(message: string): string {
    const clean = message.trim().replace(/\s+/gu, ' ');

    const chars = Array.from(clean);
    return chars.length <= TITLE_MAX_LENGTH
      ? clean
      : chars.slice(0, TITLE_MAX_LENGTH).join('').trim() + '…';
  }

  private sendEvent(res: Response, event: AdvisorStreamEvent): void {
    if (res.destroyed || res.writableEnded) return;
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  }
}

export const advisorService = new AdvisorChatService();
