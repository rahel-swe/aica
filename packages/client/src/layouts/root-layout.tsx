import { TooltipProvider } from '@/components/ui/tooltip';
import { useDocumentDirection } from '@/hooks/use-document-direction';
import { ThemeProvider } from '@/providers/theme-provider';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Outlet } from 'react-router-dom';
import { DirectionProvider } from '@/components/ui/direction';
import { getDirection } from '@/lib/get-direction';

import { authClient } from '@/lib/auth-client';
import { useState, useLayoutEffect } from 'react';
import { usePathwaysStore } from '@/stores/pathways-store';
import { useAdvisorStore } from '@/stores/advisor-store';

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: 3,
        refetchOnWindowFocus: true,
        staleTime: 1000 * 60 * 5,
      },
    },
  });
}

export default function RootLayout() {
  // Keep cached account data and the in-memory conversation inside a session.
  const userId = authClient.useSession().data?.user.id;
  return <SessionLayout key={userId ?? 'guest'} />;
}

function SessionLayout() {
  const [queryClient] = useState(createClient);
  useLayoutEffect(
    () => () => {
      queryClient.clear();
      useAdvisorStore.getState().streaming?.controller.abort();
      useAdvisorStore.setState(useAdvisorStore.getInitialState());
      usePathwaysStore.setState(usePathwaysStore.getInitialState());
    },
    [queryClient]
  );
  useDocumentDirection();
  return (
    <DirectionProvider dir={getDirection().dir}>
      <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <main className="min-h-screen bg-background text-foreground">
              <Outlet />
            </main>
          </TooltipProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </DirectionProvider>
  );
}
