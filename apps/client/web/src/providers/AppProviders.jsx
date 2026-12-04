'use client';

import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider as NextThemesProvider } from 'next-themes';
import { Direction } from 'radix-ui';
import { Toaster } from 'sonner';
import { tokens } from '@/components/ui/tokens';

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
      mutations: { retry: 0 },
    },
  });
}

export default function AppProviders({ children, dir }) {
  const [queryClient] = useState(makeQueryClient);

  return (
    <NextThemesProvider
      attribute="data-theme"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      storageKey="tabibi-theme"
      enableColorScheme={false}
    >
      <QueryClientProvider client={queryClient}>
        <Direction.Provider dir={dir}>
          {children}
          <Toaster
            position="top-center"
            dir={dir}
            toastOptions={{
              classNames: {
                toast: `${tokens.toast} rounded-lg font-[inherit] shadow-lg`,
              },
            }}
          />
        </Direction.Provider>
      </QueryClientProvider>
    </NextThemesProvider>
  );
}
