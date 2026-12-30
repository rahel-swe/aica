import mongoose, { type Types } from 'mongoose';

import { PathwayModel } from '../models/pathway-model';
import type { SupportedLocale } from '@contracts/shared/schemas/i18n';

import type {
  PathwayDurationProfile,
  PathwayTranslatableFields,
  PathwayType,
  PathwayVisibilityLayer,
  TaxonomyNodeKind,
  TaxonomyNodeTranslatableFields,
} from '@contracts/shared/types/pathway-domain-types';

export type LeanTranslations<T> = Partial<Record<string, T>>;

export interface LeanTaxonomyNodeRef {
  _id: Types.ObjectId;
  slug: string;
  kind: TaxonomyNodeKind;
  parentId: Types.ObjectId | null;
  order: number;
  translations: LeanTranslations<TaxonomyNodeTranslatableFields>;
}

export interface LeanRelatedPathwayRef {
  _id: Types.ObjectId;
  slug: string;
  type: PathwayType;
  translations: LeanTranslations<PathwayTranslatableFields>;
}

export interface LeanPathwayDoc {
  _id: Types.ObjectId;
  slug: string;
  title: string;
  summary: string;
  description: string;
  keySkills: string[];
  opportunities: string[];
  journeyPhases: string[];
  verificationNote: string;
  version: number;
  type: PathwayType;
  status: string;
  visibilityLayer: PathwayVisibilityLayer;
  durationProfile: PathwayDurationProfile;
  taxonomyNodeIds: LeanTaxonomyNodeRef[];
  relatedPathwayIds: LeanRelatedPathwayRef[];
  matchProfileId: Types.ObjectId;
  translations: LeanTranslations<PathwayTranslatableFields>;
  createdAt: Date;
  updatedAt: Date;
}

// Lean doc shape for the list endpoint — relatedPathwayIds not populated
// (not needed for list view, saves one populate join)
export type LeanPathwayListDoc = Omit<LeanPathwayDoc, 'relatedPathwayIds'> & {
  relatedPathwayIds: Types.ObjectId[];
};

// ── Populate field selectors ───────────────────────────────────────────────────
// Must include `translations` so the service can resolve locale-specific names.
const TAXONOMY_SELECT = 'slug kind parentId order translations';
const RELATED_SELECT = 'slug type translations';

// ── Repository ────────────────────────────────────────────────────────────────

class PathwayRepository {
  // ── List with cursor pagination ───────────────────────────────────────────

  async findAllActiveWithCursor(
    locale: SupportedLocale,
    search?: string,
    type?: string,
    cursor?: string,
    limit: number = 12
  ): Promise<{
    items: LeanPathwayListDoc[];
    nextCursor: string | null;
    hasMore: boolean;
  }> {
    const query: Record<string, unknown> = { status: 'active' };

    if (search?.trim()) {
      // A learner's input is literal text, including punctuation.
      query[`translations.${locale}.title`] = {
        $regex: search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        $options: 'i',
      };
    }

    if (type) query.type = type;

    if (cursor) query._id = { $lt: new mongoose.Types.ObjectId(cursor) };

    const raw = await PathwayModel.find(query)
      .populate('taxonomyNodeIds', TAXONOMY_SELECT)
      .sort({ _id: -1 })
      .limit(limit + 1)
      .lean<LeanPathwayListDoc[]>();

    let hasMore = false;
    let nextCursor: string | null = null;

    if (raw.length > limit) {
      hasMore = true;
      raw.pop();
      nextCursor = raw.at(-1)?._id.toString() ?? null;
    }

    return { items: raw, nextCursor, hasMore };
  }

  // ── Detail by slug ────────────────────────────────────────────────────────

  async findActiveDetailBySlug(slug: string): Promise<LeanPathwayDoc | null> {
    return PathwayModel.findOne({ slug, status: 'active' })
      .populate('taxonomyNodeIds', TAXONOMY_SELECT)
      .populate('relatedPathwayIds', RELATED_SELECT)
      .lean<LeanPathwayDoc>();
  }
}

export const pathwayRepository = new PathwayRepository();
