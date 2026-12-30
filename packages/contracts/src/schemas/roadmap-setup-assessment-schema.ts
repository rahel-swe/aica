import { z } from 'zod';

export const roadmapSetupCurrentStageEnum = [
  'high_school',
  'university',
  'graduate',
  'self_learning',
  'working',
] as const;

export const roadmapSetupWeeklyTimeEnum = [
  'low',
  'medium',
  'high',
  'intense',
] as const;

export const roadmapSetupTimelineEnum = [
  'sprint',
  'short',
  'medium',
  'long',
] as const;

export const roadmapSetupConstraintEnum = [
  'low_budget',
  'weak_internet',
  'no_laptop',
  'beginner',
  'inconsistent_schedule',
] as const;

export const roadmapSetupStyleEnum = [
  'fast_track',
  'balanced',
  'deep',
] as const;

// Enums using the same { error: 'message' } style as pathwayAssessment
export const roadmapSetupCurrentStage = z.enum(roadmapSetupCurrentStageEnum, {
  error: 'Please select your current stage',
});

export const roadmapSetupWeeklyTime = z.enum(roadmapSetupWeeklyTimeEnum, {
  error: 'Please select how much time you can commit weekly',
});

export const roadmapSetupTimeline = z.enum(roadmapSetupTimelineEnum, {
  error: 'Please select your desired timeline',
});

export const roadmapSetupConstraint = z.enum(roadmapSetupConstraintEnum);

export const roadmapSetupStyle = z.enum(roadmapSetupStyleEnum, {
  error: 'Please select your preferred learning style',
});

export const roadmapSetupAssessmentFormSchema = z.object({
  pickedPathwaySlug: z.string().trim().min(1),

  currentStage: roadmapSetupCurrentStage,

  weeklyTime: roadmapSetupWeeklyTime,

  timeline: roadmapSetupTimeline,

  constraints: z
    .array(roadmapSetupConstraint)
    .max(3, 'Select up to three constraints.'),

  roadmapStyle: roadmapSetupStyle,
});
