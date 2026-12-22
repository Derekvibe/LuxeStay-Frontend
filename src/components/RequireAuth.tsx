'use client';

import type { ReactNode } from 'react';
import { Redirect } from '@/lib/nav';
import { usePathname, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

/** Sends signed-out visitors to /auth and brings them back afterwards. */
export const RequireAuth = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated, isLoading } = useAuth();
  const pathname = usePathname();
  const search = useSearchParams().toString();
  if (isLoading) {
    return (
      <div className="grid min-h-[50vh] place-items-center" role="status" aria-label="Loading">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!isAuthenticated) {
    const from = pathname + (search ? `?${search}` : '');
    return <Redirect to={`/auth?from=${encodeURIComponent(from)}`} />;
  }
  return <>{children}</>;
};
