import type { MetadataRoute } from 'next';
import { getRooms, getSettings, SITE_URL } from '@/lib/server';

/** Every public page and every room, in every location. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const settings = await getSettings();
  const lounge = settings?.branches.some((b) => b.hasLounge) ? ['/lounge'] : [];
  const pages: MetadataRoute.Sitemap = ['', '/rooms', '/dining', ...lounge, '/about'].map((p) => ({
    url: `${SITE_URL}${p}`,
    changeFrequency: 'weekly',
    priority: p === '' ? 1 : 0.8,
  }));
  const lists = await Promise.all((settings?.branches ?? []).map((b) => getRooms({ branch: b.slug })));
  const seen = new Set<string>();
  for (const room of lists.flatMap((r) => r ?? [])) {
    if (seen.has(room.slug)) continue;
    seen.add(room.slug);
    pages.push({ url: `${SITE_URL}/rooms/${room.slug}`, changeFrequency: 'weekly', priority: 0.7, images: [room.imageUrl] });
  }
  return pages;
}
