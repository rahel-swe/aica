import { TaxonomyNodeModel } from '../models/taxonomy-node-model';

export class TaxonomyNodeRepository {
  async findBySlugs(slugs: string[]) {
    return TaxonomyNodeModel.find(
      { slug: { $in: slugs }, status: 'active' },
      'slug translations'
    ).lean<
      {
        slug: string;
        translations: Record<string, { name: string; description?: string }>;
      }[]
    >();
  }
}

export const taxonomyNodeRepository = new TaxonomyNodeRepository();
