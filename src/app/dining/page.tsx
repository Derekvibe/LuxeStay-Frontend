import type { Metadata } from 'next';
import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import Dining from '@/views/Dining';
import { getBranch, getMenu, serverQueryClient } from '@/lib/server';

export async function generateMetadata(): Promise<Metadata> {
  const branch = await getBranch();
  return {
    title: branch?.roomServiceEnabled ? 'Dining & room service' : 'Dining',
    description: `See the menu${branch ? ` at ${branch.name}` : ''}${branch?.roomServiceEnabled ? ' and order room service during your stay' : ''}.`,
    alternates: { canonical: '/dining' },
  };
}

export default async function DiningPage() {
  const branch = await getBranch();
  const qc = serverQueryClient();
  if (branch) {
    const menu = await getMenu(branch.slug);
    if (menu) qc.setQueryData(['menu', branch.slug], menu);
  }
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Dining />
    </HydrationBoundary>
  );
}
