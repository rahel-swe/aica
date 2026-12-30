import { roadmapSetupAssessmentFormSchema } from '@contracts/shared/schemas/roadmap-setup-assessment-schema';
import { pathwayService } from './pathway-service';
import type { RoadmapSetupAssessmentFormValues } from '@contracts/shared/types/roadmap-setup-assessment-types';
import { recommendationRepository } from '../repositories/recommendation-repository';
import { roadmapRepository } from '../repositories/roadmap-repository';
import { roadmapSetupAssessmentRepository } from '../repositories/roadmap-setup-assessment-repository';
import { roadmapGenerationService } from './roadmap-generation-service';
import type { RoadmapStepStatus } from '@contracts/shared/types/roadmap-types';
import type { IRoadmapStep } from '../models/roadmap-model';

export class RoadmapService {
  private readonly recommendationRepository = recommendationRepository;
  private readonly roadmapRepository = roadmapRepository;
  private readonly roadmapSetupAssessmentRepository =
    roadmapSetupAssessmentRepository;
  private readonly roadmapGenerationService = roadmapGenerationService;

  async generateRoadmap(userId: string) {
    const saved =
      await this.roadmapSetupAssessmentRepository.findByUserId(userId);
    if (!saved?.completed) throw new Error('Complete plan setup first.');
    const roadmapSetup = roadmapSetupAssessmentFormSchema.parse(saved);
    const pathway = await pathwayService.getPathwayDetail(
      roadmapSetup.pickedPathwaySlug,
      'en'
    );
    const recommendation =
      await this.recommendationRepository.findOneByUserIdAndSlug(
        userId,
        pathway.slug
      );

    const generated =
      await this.roadmapGenerationService.generateStructuredRoadmap({
        pathway: {
          slug: pathway.slug,
          title: pathway.title,
          summary: pathway.summary,
          description: pathway.description,
          durationProfile: pathway.durationProfile,
          journeyPhases: pathway.journeyPhases,
          keySkills: pathway.keySkills,
          opportunities: pathway.opportunities,
          verificationNote: pathway.verificationNote,
        },
        setup: roadmapSetup,
        recommendation: recommendation
          ? {
              matchPercent: recommendation.matchPercent,
              reasons: recommendation.reasons,
            }
          : undefined,
      });
    const currentLevel = this.mapCurrentLevel(roadmapSetup);
    const timeBudgetPerWeek = this.mapTimeBudget(roadmapSetup);

    const roadmap = await this.roadmapRepository.replaceActiveForUserPathway(
      userId,
      String(pathway.slug),
      {
        userId,
        pathwaySlug: pathway.slug,
        version: 1,
        status: 'active',
        title: generated.title,
        summary: generated.summary,
        currentLevel,
        timeBudgetPerWeek,
        roadmapStyle: roadmapSetup.roadmapStyle,
        phases: generated.phases,
        steps: generated.steps,
        lastGeneratedAt: new Date(),
        nextReviewAt: this.buildNextReviewAt(roadmapSetup.timeline),
        sourceRecommendation: recommendation
          ? {
              pathwayId: String(recommendation.pathwayId),
              explanation: recommendation.explanation,
              totalScore: recommendation.totalScore,
            }
          : undefined,
      }
    );

    return roadmap;
  }

  async getRoadmaps(userId: string) {
    return this.roadmapRepository.findOneByUserId(userId);
  }

  async changeStepStatus(
    roadmapId: string,
    userId: string,
    stepId: string,
    status: RoadmapStepStatus
  ) {
    const roadmap = await this.roadmapRepository.findForUpdate(
      roadmapId,
      userId
    );
    const step = roadmap?.steps.find((s) => s.id === stepId);
    if (!roadmap || !step) return null;

    // Save the learner's change and its derived progress in a single write.
    const justCompleted = status === 'completed' && step.status !== 'completed';
    step.status = status;
    if (
      justCompleted &&
      !roadmap.steps.some((s) => s.status === 'in_progress')
    ) {
      const next = roadmap.steps.find((s) => s.status === 'pending');
      if (next) next.status = 'in_progress';
    }
    for (const phase of roadmap.phases) {
      phase.status = this.derivePhaseStatus(
        roadmap.steps.filter((s) => s.phaseId === phase.id)
      );
    }
    return roadmap.save();
  }

  private derivePhaseStatus(phaseSteps: IRoadmapStep[]): RoadmapStepStatus {
    if (phaseSteps.length === 0) return 'pending';

    if (phaseSteps.every((s) => s.status === 'completed')) return 'completed';

    if (
      phaseSteps.some(
        (s) => s.status === 'in_progress' || s.status === 'completed'
      )
    )
      return 'in_progress';

    return 'pending';
  }

  async deleteMyRoadmap(roadmapId: string, userId: string) {
    const result = await this.roadmapRepository.delete(roadmapId, userId);
    return result;
  }

  private mapCurrentLevel(setup: RoadmapSetupAssessmentFormValues) {
    if (setup.currentStage === 'high_school') return 'school';
    if (setup.currentStage === 'university') return 'student';
    if (setup.currentStage === 'graduate') return 'graduate';
    if (setup.currentStage === 'working') return 'working';
    return 'self-learning';
  }

  private mapTimeBudget(setup: RoadmapSetupAssessmentFormValues) {
    if (setup.weeklyTime === 'low') return '2-4 hours per week';
    if (setup.weeklyTime === 'medium') return '5-8 hours per week';
    if (setup.weeklyTime === 'high') return '9-12 hours per week';
    return '13+ hours per week';
  }

  private buildNextReviewAt(
    timeline: RoadmapSetupAssessmentFormValues['timeline']
  ) {
    const date = new Date();

    if (timeline === 'short') {
      date.setDate(date.getDate() + 21);
      return date;
    }

    if (timeline === 'medium') {
      date.setDate(date.getDate() + 45);
      return date;
    }

    date.setDate(date.getDate() + 75);
    return date;
  }
}

export const roadmapService = new RoadmapService();
