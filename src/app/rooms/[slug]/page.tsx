import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import RoomDetail from '@/views/RoomDetail';
import { getRoom, getSettings, jsonLd, serverQueryClient, SITE_URL, summary } from '@/lib/server';
import { formatMoney } from '@/lib/api';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const room = await getRoom((await params).slug);
  if (!room) return { title: 'Room not found', robots: { index: false } };
  const price = formatMoney(room.pricePerNight, room.currency);
  return {
    title: room.name,
    description: summary(`${room.description} From ${price} a night.`),
    alternates: { canonical: `/rooms/${room.slug}` },
    openGraph: {
      title: room.name,
      description: summary(room.description),
      images: [{ url: room.imageUrl, alt: room.name }],
    },
  };
}

export default async function RoomPage({ params }: Props) {
  const { slug } = await params;
  const [room, settings] = await Promise.all([getRoom(slug), getSettings()]);
  if (!room) notFound();

  const qc = serverQueryClient();
  qc.setQueryData(['room', slug], room);

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'HotelRoom',
    name: room.name,
    description: room.description,
    url: `${SITE_URL}/rooms/${room.slug}`,
    image: [room.imageUrl, ...room.gallery].filter(Boolean),
    occupancy: { '@type': 'QuantitativeValue', maxValue: room.capacity },
    bed: room.bedType ?? undefined,
    amenityFeature: room.features.map((f) => ({ '@type': 'LocationFeatureSpecification', name: f, value: true })),
    containedInPlace: settings ? { '@type': 'Hotel', name: settings.name } : undefined,
  };

  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />
      <Suspense>
        <RoomDetail />
      </Suspense>
    </HydrationBoundary>
  );
}
