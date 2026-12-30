import { RoadmapModel } from '../models/roadmap-model';

export class RoadmapRepository {
  async create(data: any) {
    return RoadmapModel.create(data);
  }

  async replaceActiveForUserPathway(
    userId: string,
    pathwaySlug: string,
    data: any
  ) {
    return RoadmapModel.findOneAndUpdate(
      {
        userId,
        pathwaySlug,
        status: 'active',
      },
      {
        $set: data,
        $inc: { __v: 1 },
      },
      {
        upsert: true,
        returnDocument: 'after',
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );
  }

  async findOneByUserId(userId: string) {
    return RoadmapModel.findOne({ userId, status: 'active' })
      .sort({ updatedAt: -1 })
      .lean();
  }

  async findForUpdate(roadmapId: string, userId: string) {
    return RoadmapModel.findOne({ _id: roadmapId, userId, status: 'active' });
  }

  async delete(roadmapId: string, userId: string) {
    return RoadmapModel.findOneAndDelete({ _id: roadmapId, userId });
  }
}

export const roadmapRepository = new RoadmapRepository();
