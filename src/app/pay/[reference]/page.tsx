import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RequireAuth } from '@/components/RequireAuth';
import View from '@/views/Pay';

export const metadata: Metadata = { title: 'Payment', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <Suspense>
      <RequireAuth>
        <View />
      </RequireAuth>
    </Suspense>
  );
}
