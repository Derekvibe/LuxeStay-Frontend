import type { Metadata } from 'next';
import { Suspense } from 'react';
import View from '@/views/Auth';

export const metadata: Metadata = { title: 'Sign in', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <Suspense>
      <View />
    </Suspense>
  );
}
