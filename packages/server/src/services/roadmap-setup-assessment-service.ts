import { PathwayModel } from '../models/pathway-model';
import type { RoadmapSetupAssessmentFormValues } from '@contracts/shared/types/roadmap-setup-assessment-types';
import { roadmapSetupAssessmentRepository } from '../repositories/roadmap-setup-assessment-repository';

export class RoadmapSetupAssessmentService {
  private static readonly roadmapSetupRepo = roadmapSetupAssessmentRepository;

  static async submitRoadmapSetupAssessment(
    userId: string,
    data: RoadmapSetupAssessmentFormValues
  ) {
    if (
      !(await PathwayModel.exists({
        slug: data.pickedPathwaySlug,
        status: 'active',
      }))
    ) {
      throw new Error('Choose an available career.');
    }
    const existing = await this.roadmapSetupRepo.findByUserId(userId);

    if (existing) {
      return await this.roadmapSetupRepo.updateByUserId(userId, {
        ...data,
        completed: true,
        stepsCompleted: 5,
      });
    }

    return await this.roadmapSetupRepo.create({
      userId,
      ...data,
      completed: true,
      stepsCompleted: 5,
    });
  }

  static async getRoadmapSetupStatus(userId: string) {
    return await this.roadmapSetupRepo.findByUserId(userId);
  }

  static async deleteRoadmapSetup(roadmapSetupId: string, userId: string) {
    return await this.roadmapSetupRepo.deleteByUserId(roadmapSetupId, userId);
  }
}
