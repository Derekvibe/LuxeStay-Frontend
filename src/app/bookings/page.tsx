import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RequireAuth } from '@/components/RequireAuth';
import View from '@/views/MyBookings';

export const metadata: Metadata = { title: 'My bookings', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <Suspense>
      <RequireAuth>
        <View />
      </RequireAuth>
    </Suspense>
  );
}
