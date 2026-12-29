import { authClient } from '@/lib/auth-client';
import { getDashboard } from '@/services/dashboard-service';
import { useQuery } from '@tanstack/react-query';

export const dashboardQueryKey = ['dashboard'] as const;

export const useDashboardQuery = () => {
  const userId = authClient.useSession().data?.user.id;
  return useQuery({
    queryKey: [...dashboardQueryKey, userId],
    enabled: !!userId,
    queryFn: getDashboard,
  });
};
