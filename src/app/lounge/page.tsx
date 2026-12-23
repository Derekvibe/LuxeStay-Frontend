import type { Metadata } from 'next';
import { Suspense } from 'react';
import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import Lounge from '@/views/Lounge';
import { getBranch, getLoungeSpaces, serverQueryClient } from '@/lib/server';

export async function generateMetadata(): Promise<Metadata> {
  const branch = await getBranch();
  return {
    title: 'Lounge reservations',
    description: `Reserve a table or a private space${branch ? ` at ${branch.name}` : ''}. No room booking needed.`,
    alternates: { canonical: '/lounge' },
  };
}

export default async function LoungePage() {
  const branch = await getBranch();
  const qc = serverQueryClient();
  if (branch) {
    const spaces = await getLoungeSpaces(branch.slug);
    if (spaces) qc.setQueryData(['lounge-spaces', branch.slug], spaces);
  }
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense>
        <Lounge />
      </Suspense>
    </HydrationBoundary>
  );
}
