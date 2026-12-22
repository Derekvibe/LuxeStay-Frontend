import type { Metadata } from 'next';
import { Suspense } from 'react';
import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import Rooms from '@/views/Rooms';
import { staySearchFrom } from '@/lib/queries';
import { getBranch, getRooms, serverQueryClient } from '@/lib/server';

export async function generateMetadata(): Promise<Metadata> {
  const branch = await getBranch();
  return {
    title: 'Rooms',
    description: `Rooms and suites${branch ? ` at ${branch.name}` : ''}. Choose your dates to see live availability and book directly.`,
    alternates: { canonical: '/rooms' },
  };
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function RoomsPage({ searchParams }: Props) {
  const raw = await searchParams;
  const search = staySearchFrom({ get: (k) => (typeof raw[k] === 'string' ? (raw[k] as string) : null) });
  const branch = await getBranch();
  const qc = serverQueryClient();
  if (branch) {
    const key = { ...search, branch: branch.slug };
    const rooms = await getRooms(key);
    if (rooms) qc.setQueryData(['rooms', key], rooms);
  }
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense>
        <Rooms />
      </Suspense>
    </HydrationBoundary>
  );
}
