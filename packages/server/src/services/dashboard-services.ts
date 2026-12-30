import type {
  DashboardNextActionType,
  DashboardResponse,
  DashboardStatus,
} from '@contracts/shared/types/dashboard-types';
import { PathwayAssessmentRepository } from '../repositories/pathway-assessment-repository';
import { recommendationRepository } from '../repositories/recommendation-repository';
import { roadmapRepository } from '../repositories/roadmap-repository';
import { roadmapSetupAssessmentRepository } from '../repositories/roadmap-setup-assessment-repository';
import type { User } from 'better-auth';
import type { IRoadmap } from '../models/roadmap-model';
import { workersAIConfig } from '../llm/llm-client';
import type { IRecommendation } from '../models/recommendation-model';

type DashboardRoadmap = DashboardResponse['roadmap'];
type DashboardRecommendation = DashboardResponse['recommendation'];

export class DashboardService {
  private readonly pathwayAssessmentRepo = PathwayAssessmentRepository;
  private readonly recommendationRepo = recommendationRepository;
  private readonly roadmapRepo = roadmapRepository;
  private readonly roadmapSetupAssessmentRepo =
    roadmapSetupAssessmentRepository;

  async getDashboardData(user: User): Promise<DashboardResponse> {
    const [onboarding, recommendations, roadmapSetup, roadmap] =
      await Promise.all([
        this.pathwayAssessmentRepo.findByUserId(user.id),
        this.recommendationRepo.findAllByUserId(user.id, 3),
        this.roadmapSetupAssessmentRepo.findByUserId(user.id),
        this.roadmapRepo.findOneByUserId(user.id),
      ]);

    const onboardingCompleted = Boolean(onboarding?.completed);
    const roadmapSetupCompleted = Boolean(roadmapSetup?.completed);

    const recommendation = this.buildRecommendation(recommendations);
    const roadmapSummary = this.buildRoadmapSummary(roadmap);

    const status = this.resolveStatus({
      onboardingCompleted,
      roadmapSetupCompleted,
      hasRecommendations: recommendation.hasRecommendations,
      hasRoadmap: roadmapSummary.hasRoadmap,
    });

    return {
      profile: {
        name: user.name,
        email: user.email,
        onboardingCompleted,
        roadmapSetupCompleted,
      },
      status,
      nextActionType: this.buildNextActionType(status),
      recommendation,
      roadmap: roadmapSummary,
      insights: this.buildInsights({
        onboardingCompleted,
        recommendation,
        roadmap: roadmapSummary,
        roadmapSetupCompleted,
      }),
    };
  }

  private buildRecommendation(
    recommendations: IRecommendation[]
  ): DashboardRecommendation {
    const top = recommendations.slice(0, 3).map((item) => ({
      pathwaySlug: item.pathwaySlug,
      score: Number(item.totalScore.toFixed(2)),
      rank: item.rank,
      reasons: item.reasons.slice(0, 2),
    }));

    return {
      hasRecommendations: top.length > 0,
      top,
    };
  }

  private buildRoadmapSummary(roadmap: IRoadmap | null): DashboardRoadmap {
    if (!roadmap) {
      return {
        hasRoadmap: false,
        progressPercent: 0,
        completedSteps: 0,
        inProgressSteps: 0,
        notStartedSteps: 0,
        totalSteps: 0,
      };
    }

    const steps = roadmap.steps ?? [];
    const completedSteps = steps.filter(
      (step) => step.status === 'completed'
    ).length;
    const notStartedSteps = steps.filter(
      (step) => step.status === 'pending'
    ).length;
    const inProgressSteps = steps.filter(
      (step) => step.status === 'in_progress'
    ).length;

    const totalSteps = steps.length;
    const nextStep = steps.find((step) => step.status !== 'completed');
    const currentPhase = nextStep
      ? roadmap.phases?.find((phase) => phase.id === nextStep.phaseId)
      : roadmap.phases?.find((phase) => phase.status !== 'completed');
    const progressPercent =
      totalSteps === 0 ? 0 : Math.round((completedSteps / totalSteps) * 100);

    return {
      hasRoadmap: true,
      roadmapId: String(roadmap._id),
      pathwaySlug: String(roadmap.pathwaySlug),
      title: roadmap.title,
      summary: roadmap.summary,
      progressPercent,
      completedSteps,
      notStartedSteps,
      inProgressSteps,
      totalSteps,
      currentPhase: currentPhase?.title,
      nextStep: nextStep
        ? {
            id: nextStep.id,
            title: nextStep.title,
            estimatedTime: nextStep.estimatedTime,
            difficulty: nextStep.difficulty,
          }
        : undefined,
      nextReviewAt: roadmap.nextReviewAt
        ? new Date(roadmap.nextReviewAt).toISOString()
        : undefined,
    };
  }

  private resolveStatus(input: {
    onboardingCompleted: boolean;
    hasRecommendations: boolean;
    roadmapSetupCompleted: boolean;
    hasRoadmap: boolean;
  }): DashboardStatus {
    if (input.hasRoadmap) return 'active';
    if (!input.onboardingCompleted) return 'needs_onboarding';
    if (!input.hasRecommendations) return 'needs_recommendations';
    if (!input.roadmapSetupCompleted) return 'needs_roadmap_setup';
    return 'needs_roadmap';
  }

  private buildNextActionType(
    status: DashboardStatus
  ): DashboardNextActionType {
    if (status === 'active') return 'continue_roadmap';
    if (status === 'needs_onboarding') return 'complete_onboarding';
    if (status === 'needs_roadmap' && workersAIConfig())
      return 'generate_roadmap';
    // A career has to be selected before we can start a plan.
    return 'review_recommendations';
  }

  private buildInsights(input: {
    onboardingCompleted: boolean;
    roadmapSetupCompleted: boolean;
    recommendation: DashboardRecommendation;
    roadmap: DashboardRoadmap;
  }): DashboardResponse['insights'] {
    return {
      profileAssessmentCompleted: input.onboardingCompleted,
      roadmapSetupCompleted: input.roadmapSetupCompleted,
      topPathwaySlug: input.recommendation.top[0]?.pathwaySlug ?? undefined,
      topRecommendedPathwayScore:
        input.recommendation.top[0]?.score ?? undefined,
      roadmapCompletedSteps: input.roadmap.completedSteps,
      roadmapTotalSteps: input.roadmap.totalSteps,
      roadmapProgressPercent: input.roadmap.progressPercent,
      hasRoadmap: input.roadmap.hasRoadmap,
    };
  }
}

export const dashboardService = new DashboardService();
