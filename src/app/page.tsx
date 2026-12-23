import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import Home from '@/views/Home';
import { getBranch, getMenu, getRooms, getSettings, jsonLd, serverQueryClient, SITE_URL } from '@/lib/server';

export default async function HomePage() {
  const [settings, branch] = await Promise.all([getSettings(), getBranch()]);
  const qc = serverQueryClient();
  if (branch) {
    const [rooms, menu] = await Promise.all([getRooms({ branch: branch.slug }), getMenu(branch.slug)]);
    if (rooms) qc.setQueryData(['rooms', { branch: branch.slug }], rooms);
    if (menu) qc.setQueryData(['menu', branch.slug], menu);
  }

  // Tells search engines this is a hotel (name, address, phone, photo).
  const hotel = settings && {
    '@context': 'https://schema.org',
    '@type': 'Hotel',
    name: settings.name,
    description: settings.description || settings.tagline || undefined,
    url: SITE_URL,
    image: settings.heroImageUrl ?? branch?.heroImageUrl ?? undefined,
    logo: settings.logoUrl ?? undefined,
    telephone: branch?.phone ?? undefined,
    email: branch?.email ?? settings.email ?? undefined,
    address: branch && (branch.address || branch.city || branch.state || branch.country)
      ? {
          '@type': 'PostalAddress',
          streetAddress: branch.address ?? undefined,
          addressLocality: branch.city ?? undefined,
          addressRegion: branch.state ?? undefined,
          addressCountry: branch.country ?? undefined,
        }
      : undefined,
    checkinTime: branch?.checkInTime,
    checkoutTime: branch?.checkOutTime,
  };

  return (
    <HydrationBoundary state={dehydrate(qc)}>
      {hotel && <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(hotel)} />}
      <Home />
    </HydrationBoundary>
  );
}
