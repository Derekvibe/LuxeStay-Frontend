import type { Metadata } from 'next';
import About from '@/views/About';
import { getSettings, summary } from '@/lib/server';

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: 'About',
    description: summary(s?.description) || `About ${s?.name ?? 'the hotel'}, our policies and how to reach us.`,
    alternates: { canonical: '/about' },
  };
}

export default function AboutPage() {
  return <About />;
}
