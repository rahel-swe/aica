import {
  changeRoadmapStepStatus,
  deleteMyRoadmap,
  generateRoadmap,
  getMyRoadmap,
} from '@/services/roadmap-service';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { profileKeys } from './profile-query';
import { dashboardQueryKey } from './dashboard-query';

export const roadmapQueryKey = ['roadmap', 'me'] as const;

export const useRoadmapQuery = () => {
  return useQuery({
    queryKey: roadmapQueryKey,
    queryFn: getMyRoadmap,
  });
};

export const useGenerateRoadmapMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: generateRoadmap,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: profileKeys.me() });
      queryClient.invalidateQueries({ queryKey: dashboardQueryKey });
      queryClient.invalidateQueries({ queryKey: roadmapQueryKey });
    },
  });
};

export const useRoadmapStepStatusMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: changeRoadmapStepStatus,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: roadmapQueryKey });
      queryClient.invalidateQueries({ queryKey: dashboardQueryKey });
    },
  });
};

export const useRoadmapDeleteMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteMyRoadmap,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: profileKeys.me() });
      queryClient.invalidateQueries({ queryKey: roadmapQueryKey });
      queryClient.invalidateQueries({ queryKey: dashboardQueryKey });
    },
  });
};
