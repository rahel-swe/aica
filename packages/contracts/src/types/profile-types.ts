export type ProfileStatusResponse = {
  success: boolean;
  message: string;
  data: {
    aiEnabled: boolean;
    hasRoadmap: boolean;
    hasConversations: boolean;
    user: {
      id: string;
      name?: string | null;
      email: string;
      image?: string | null;
      emailVerified?: boolean;
      createdAt?: string | Date;
      updatedAt?: string | Date;
    };
    assessments: {
      pathwayAssessmentCompleted: boolean;
      pathwayAssessmentId?: string;
      roadmapSetupAssessmentId?: string;
      roadmapSetupCompleted: boolean;
    };
  };
};
