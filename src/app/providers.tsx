import { type ReactNode, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { useDocumentLanguage } from '@/hooks/useDocumentLanguage';
import { useThemeSync } from '@/hooks/useThemeSync';
import { useUserDataSync } from '@/hooks/useUserDataSync';

function AppEffects() {
  useThemeSync();
  useDocumentLanguage();
  useUserDataSync();
  return null;
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <AppEffects />
        {children}
      </QueryClientProvider>
    </MotionConfig>
  );
}
