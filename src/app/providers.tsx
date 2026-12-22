'use client';

import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { SettingsProvider } from '@/contexts/SettingsContext';
import { CartProvider } from '@/contexts/CartContext';
import { getQueryClient } from '@/lib/query-client';
import type { BrandSettings } from '@/lib/types';

export function Providers({
  children,
  initialSettings,
  initialLocation,
}: {
  children: ReactNode;
  initialSettings: BrandSettings | null;
  initialLocation: string | null;
}) {
  const queryClient = getQueryClient();
  return (
    <QueryClientProvider client={queryClient}>
      <SettingsProvider initialSettings={initialSettings} initialLocation={initialLocation}>
        <ThemeProvider>
          <AuthProvider>
            <CartProvider>
              <TooltipProvider>
                <Toaster />
                {children}
              </TooltipProvider>
            </CartProvider>
          </AuthProvider>
        </ThemeProvider>
      </SettingsProvider>
    </QueryClientProvider>
  );
}
