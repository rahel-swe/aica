import { pathwayAssessmentFormSchema } from '@contracts/shared/schemas/pathway-assessment-schema';
import { roadmapSetupAssessmentFormSchema } from '@contracts/shared/schemas/roadmap-setup-assessment-schema';
import { PathwayAssessmentRepository } from '@/src/repositories/pathway-assessment-repository';
import { pathwayRepository } from '@/src/repositories/pathway-repository';
import { recommendationRepository } from '@/src/repositories/recommendation-repository';
import { roadmapRepository } from '@/src/repositories/roadmap-repository';
import { roadmapSetupAssessmentRepository } from '@/src/repositories/roadmap-setup-assessment-repository';

import type {
  AdvisorContext,
  AdvisorContextSource,
  AdvisorRoadmapData,
  AdvisorChatRequest,
} from '@contracts/shared/types/advisor-types';
import type {
  RoadmapPhase,
  RoadmapStep,
  PathwayRoadmap,
} from '@contracts/shared/types/roadmap-types';

export class AdvisorContextBuilder {
  // ─── Building fresh context from DB
  // Calling once per conversation creation only — not every message.

  async build(
    userId: string,
    request: AdvisorChatRequest
  ): Promise<AdvisorContext> {
    const [onboardingRaw, recommendationsRaw, roadmapSetup, roadmap] =
      await Promise.all([
        PathwayAssessmentRepository.findByUserId(userId),
        recommendationRepository.findAllByUserId(userId),
        roadmapSetupAssessmentRepository.findByUserId(userId),
        roadmapRepository.findOneByUserId(userId),
      ]);

    const onboarding =
      pathwayAssessmentFormSchema.safeParse(onboardingRaw?.toObject()).data ??
      null;
    const recommendations = (recommendationsRaw ?? []).slice(0, 3).map((r) => ({
      slug: r.pathwaySlug,
      explaination: r.explanation,
      rank: r.rank,
      totalScore: r.totalScore,
      reasons: r.reasons ?? [],
    }));

    const roadmapData = roadmap as PathwayRoadmap | null;
    const roadmapSetupData =
      roadmapSetupAssessmentFormSchema.safeParse(roadmapSetup).data ?? null;

    const selectedPathwaySlug =
      roadmapData?.pathwaySlug ??
      roadmapSetupData?.pickedPathwaySlug ??
      recommendations[0]?.slug;

    const selectedPathwayRaw = selectedPathwaySlug
      ? await pathwayRepository
          .findActiveDetailBySlug(String(selectedPathwaySlug))
          .then((p) => p)
      : null;

    const selectedPathway = selectedPathwayRaw
      ? {
          title: selectedPathwayRaw.title,
          slug: selectedPathwayRaw.slug,
          type: selectedPathwayRaw.type,
          summary: selectedPathwayRaw.summary,
          description: selectedPathwayRaw.description,
          keySkills: selectedPathwayRaw.keySkills ?? [],
          opportunities: selectedPathwayRaw.opportunities ?? [],
          durationProfile: selectedPathwayRaw.durationProfile ?? {},
          journeyPhases: selectedPathwayRaw.journeyPhases ?? [],
          verificationNote: selectedPathwayRaw.verificationNote,
        }
      : null;

    const roadmapNormalized: AdvisorRoadmapData | null = roadmapData
      ? {
          title: roadmapData.title,
          summary: roadmapData.summary,
          currentLevel: roadmapData.currentLevel,
          timeBudgetPerWeek: roadmapData.timeBudgetPerWeek,
          roadmapStyle: roadmapData.roadmapStyle,
          nextReviewAt: roadmapData.nextReviewAt,
          pathwaySlug: String(roadmapData.pathwaySlug ?? ''),
          phases: (roadmapData.phases ?? []).map((p: RoadmapPhase) => ({
            id: p.id,
            phase: p.phase,
            title: p.title,
            objective: p.objective,
            status: p.status,
            order: p.order,
          })),
          steps: (roadmapData.steps ?? []).map((s: RoadmapStep) => ({
            id: s.id,
            phaseId: s.phaseId,
            title: s.title,
            why: s.why,
            status: s.status,
            estimatedTime: s.estimatedTime,
            difficulty: s.difficulty,
            evidenceOfCompletion: s.evidenceOfCompletion,
            order: s.order,
          })),
        }
      : null;

    const context: AdvisorContext = {
      onboarding,
      recommendations,
      selectedPathway,
      roadmapSetup: roadmapSetupData,
      roadmap: roadmapNormalized,
      selectedRoadmapStep: null,
    };

    // If the request targets a specific step, resolve it now so it's in the snapshot
    if (request.roadmapStep)
      context.selectedRoadmapStep = this.resolveStep(
        request.roadmapStep,
        roadmapNormalized
      );

    return context;
  }

  // ─── Helpers ─────────────────────────────────────────────────────────────────

  private resolveStep(
    step: { phaseId: string; stepId: string },
    roadmap: AdvisorRoadmapData | null
  ) {
    if (!roadmap) return null;

    const matchedStep = roadmap.steps.find(
      (s) => s.id === step.stepId && s.phaseId === step.phaseId
    );
    if (!matchedStep) return null;

    const phase = roadmap.phases.find((p) => p.id === step.phaseId) ?? null;

    return { phase, step: matchedStep };
  }

  resolveSources(context: AdvisorContext): AdvisorContextSource[] {
    const sources: AdvisorContextSource[] = [];

    if (context.onboarding) sources.push('onboarding');

    if (context.recommendations.length) sources.push('recommendations');

    if (context.selectedPathway) {
      sources.push('pathway');
      sources.push('pathwayKnowledge');
    }

    if (context.roadmapSetup) sources.push('roadmapSetup');

    if (context.roadmap) sources.push('roadmap');

    return sources;
  }

  // Older snapshots may contain account and database fields. Only pass the
  // assessment answers and career context through to the provider.
  forPrompt(snapshot: Record<string, unknown>) {
    return {
      onboarding: pathwayAssessmentFormSchema.safeParse(snapshot.onboarding)
        .data,
      roadmapSetup: roadmapSetupAssessmentFormSchema.safeParse(
        snapshot.roadmapSetup
      ).data,
      selectedPathway: snapshot.selectedPathway,
      recommendations: snapshot.recommendations,
      roadmap: snapshot.roadmap,
      selectedRoadmapStep: snapshot.selectedRoadmapStep,
    };
  }

  // Deep-clone via JSON serialization — strips Mongoose internals, Dates become strings.
  // This is intentional: the snapshot is a plain object, not a live document.
  toSnapshot(context: AdvisorContext): Record<string, unknown> {
    return JSON.parse(JSON.stringify(context));
  }
}

export const advisorContextBuilder = new AdvisorContextBuilder();
