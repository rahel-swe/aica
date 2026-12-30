import { isDeepStrictEqual } from 'node:util';
import {
  RecommendationModel,
  type IRecommendation,
} from '../models/recommendation-model';

// ── Types ────────────────────────────────────────────────────────────────────

export type RecommendationInsertDoc = Omit<
  IRecommendation,
  'createdAt' | 'updatedAt' | 'hasExplanation'
>;

export type StaleVersionBatch = {
  userId: string;
  matchingVersion: number;
};

// ── Repository ────────────────────────────────────────────────────────────────

class RecommendationRepository {
  // ── Read ──────────────────────────────────────────────────────────────────

  /** All recommendations for a user, ordered by rank. */
  async findAllByUserId(
    userId: string,
    limit = 50
  ): Promise<IRecommendation[]> {
    return RecommendationModel.find({ userId })
      .sort({ rank: 1 })
      .limit(limit)
      .lean<IRecommendation[]>();
  }

  /** Quick existence check without loading full documents. */
  async existsByUserId(userId: string): Promise<boolean> {
    const doc = await RecommendationModel.exists({ userId });
    return doc !== null;
  }

  /**
   * Single recommendation by id — verifies ownership.
   * Used by explanation endpoint before generating/serving LLM explanation.
   */
  async findOneByIdAndUserId(
    id: string,
    userId: string
  ): Promise<IRecommendation | null> {
    return RecommendationModel.findOne({
      _id: id,
      userId,
    }).lean<IRecommendation>();
  }

  /** Find by userId + pathwaySlug — for targeted re-scoring of one pathway. */
  async findOneByUserIdAndSlug(
    userId: string,
    pathwaySlug: string
  ): Promise<IRecommendation | null> {
    return RecommendationModel.findOne({
      userId,
      pathwaySlug,
    }).lean<IRecommendation>();
  }

  /**
   * Distinct user IDs that have stale recommendations.
   * Used by rescoring service to find who needs a re-score.
   */

  async findStaleUserIds(
    currentVersion: number,
    limit = 100
  ): Promise<string[]> {
    const result = await RecommendationModel.aggregate<{ _id: string }>([
      { $match: { matchingVersion: { $lt: currentVersion } } },
      { $group: { _id: '$userId' } },
      { $limit: limit },
    ]);

    return result.map((r) => String(r._id));
  }

  /**
   * Distinct user IDs that have a recommendation for a specific pathway.
   * Used when a pathway's match profile is updated — those users need re-scoring.
   */
  async findAffectedUserIdsByPathwaySlug(
    pathwaySlug: string
  ): Promise<string[]> {
    const result = await RecommendationModel.aggregate<{ _id: string }>([
      { $match: { pathwaySlug } },
      { $group: { _id: '$userId' } },
    ]);

    return result.map((r) => String(r._id));
  }

  async getCurrentMatchingVersion(userId: string): Promise<number | null> {
    const doc = await RecommendationModel.findOne(
      { userId },
      { matchingVersion: 1 }
    ).lean<Pick<IRecommendation, 'matchingVersion'>>();

    return doc?.matchingVersion ?? null;
  }

  // A standalone local MongoDB has no multi-document transactions. Validate
  // before writing and never clear the learner's list ahead of a replacement.
  async replaceAllForUser(userId: string, docs: RecommendationInsertDoc[]) {
    if (!docs.length) throw new Error('No careers available to match.');
    const existing = await this.findAllByUserId(userId, 0);
    const bySlug = new Map(existing.map((item) => [item.pathwaySlug, item]));
    const updates = docs.map((doc) => {
      if (String(doc.userId) !== userId) throw new Error('Unexpected account.');
      const error = new RecommendationModel(doc).validateSync();
      if (error) throw error;
      const previous = bySlug.get(doc.pathwaySlug);
      const unchanged =
        previous &&
        previous.matchingVersion === doc.matchingVersion &&
        previous.totalScore === doc.totalScore &&
        isDeepStrictEqual(
          previous.sourceProfileSnapshot,
          doc.sourceProfileSnapshot
        );
      return {
        updateOne: {
          filter: { userId, pathwaySlug: doc.pathwaySlug },
          update: {
            $set: doc,
            ...(!unchanged && {
              $unset: {
                explanation: 1,
                explanationModel: 1,
                explanationGeneratedAt: 1,
              } as const,
            }),
          },
          upsert: true,
        },
      };
    });
    await RecommendationModel.bulkWrite(updates);
    await RecommendationModel.deleteMany({
      userId,
      pathwaySlug: { $nin: docs.map((doc) => doc.pathwaySlug) },
    });
  }

  /**
   * Cache the LLM explanation after a "Why?" request.
   * Does not touch any other field.
   */
  async updateExplanation(
    recommendation: IRecommendation,
    explanation: string,
    modelName: string
  ): Promise<void> {
    await RecommendationModel.updateOne(
      {
        _id: recommendation._id,
        userId: recommendation.userId,
        updatedAt: recommendation.updatedAt,
      },
      {
        $set: {
          explanation,
          explanationModel: modelName,
          explanationGeneratedAt: new Date(),
        },
      }
    );
  }
}

export const recommendationRepository = new RecommendationRepository();
