import type { AdvisorChatMessage } from '@contracts/shared/types/advisor-types';
import { AdvisorConversationModel } from '../models/advisor-conversation-model';

const MAX_HISTORY_FOR_LIST = 20;

export class AdvisorConversationRepository {
  // ─── Write

  async create(data: {
    userId: string;
    title: string;
    contextSnapshot: Record<string, unknown>;
    firstMessage: AdvisorChatMessage;
  }) {
    return AdvisorConversationModel.create({
      userId: data.userId,
      title: data.title,
      messages: [data.firstMessage],
      contextSnapshot: data.contextSnapshot,
    });
  }

  async appendQuestion(
    userId: string,
    conversationId: string,
    message: AdvisorChatMessage
  ) {
    return AdvisorConversationModel.findOneAndUpdate(
      { _id: conversationId, userId },
      { $push: { messages: message } },
      { returnDocument: 'after', lean: true }
    );
  }

  // Compare the last ID and length so a late response cannot replace a newer turn.
  async saveReply(
    userId: string,
    conversationId: string,
    messages: AdvisorChatMessage[],
    reply: AdvisorChatMessage,
    editedQuestion?: string
  ) {
    const last = messages.at(-1);
    if (!last?.id) return false;
    const length = messages.length;
    const index = last.role === 'assistant' ? length - 1 : length;
    const result = await AdvisorConversationModel.updateOne(
      {
        _id: conversationId,
        userId,
        [`messages.${length - 1}.id`]: last.id,
        [`messages.${length}`]: { $exists: false },
      },
      {
        $set: {
          [`messages.${index}`]: reply,
          ...(editedQuestion
            ? { [`messages.${index - 1}.content`]: editedQuestion }
            : {}),
        },
      },
      { runValidators: true }
    );
    return result.modifiedCount === 1;
  }

  // ─── Read

  async findByIdAndUserId(userId: string, conversationId?: string) {
    return AdvisorConversationModel.findOne({
      _id: conversationId,
      userId,
    }).lean();
  }

  // Returns summaries for the sidebar/conversation list.
  // Uses $slice on messages to grab only the last message for preview.
  async findRecentByUserId(userId: string, limit = MAX_HISTORY_FOR_LIST) {
    return AdvisorConversationModel.find({ userId })
      .sort({ updatedAt: -1 })
      .limit(limit)
      .select({
        title: 1,
        messages: { $slice: -1 },
        createdAt: 1,
        updatedAt: 1,
      })
      .lean();
  }

  // ─── Delete

  async deleteByIdAndUserId(conversationId: string, userId: string) {
    return AdvisorConversationModel.findOneAndDelete({
      _id: conversationId,
      userId,
    });
  }
}

export const advisorConversationRepository =
  new AdvisorConversationRepository();
