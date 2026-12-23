/**
 * Data for pages rendered on the website's server. Public endpoints only; a
 * guest's own data (bookings, orders) is always loaded in their browser.
 */
import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { QueryClient } from '@tanstack/react-query';
import type { Branch, BrandSettings, LoungeSpace, MenuCategory, Room } from './types';
import { toQuery, type StaySearch } from './queries';

const API = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/$/, '');

export const LOCATION_COOKIE = 'hotel-location';

/** GET from the API. Returns null if the API is unreachable, so pages still render. */
async function get<T>(path: string, revalidate: number | false): Promise<T | null> {
  try {
    const res = await fetch(`${API}${path}`, {
      headers: { 'X-Client-App': 'web', Accept: 'application/json' },
      ...(revalidate === false ? { cache: 'no-store' as const } : { next: { revalidate } }),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export const getSettings = cache(async () => (await get<{ settings: BrandSettings }>('/api/settings', 60))?.settings ?? null);

/** The location the visitor picked (cookie), or the first open one. */
export const getBranch = cache(async (): Promise<Branch | null> => {
  const settings = await getSettings();
  const branches = settings?.branches ?? [];
  const chosen = (await cookies()).get(LOCATION_COOKIE)?.value;
  return branches.find((b) => b.slug === chosen) ?? branches[0] ?? null;
});

export const getRooms = (search: StaySearch) =>
  // Availability changes by the minute; plain room lists can be cached briefly.
  get<{ rooms: Room[] }>(`/api/rooms${toQuery(search)}`, search.checkIn ? false : 60).then((r) => r?.rooms ?? null);

export const getRoom = cache((slug: string) =>
  get<{ room: Room }>(`/api/rooms/${encodeURIComponent(slug)}`, 60).then((r) => r?.room ?? null),
);

export const getMenu = (branch: string) =>
  get<{ categories: MenuCategory[] }>(`/api/menu?branch=${encodeURIComponent(branch)}`, 60).then((r) => r?.categories ?? null);

export const getLoungeSpaces = (branch: string) =>
  get<{ spaces: LoungeSpace[] }>(`/api/lounge/spaces?branch=${encodeURIComponent(branch)}`, 60).then((r) => r?.spaces ?? null);

/** A fresh cache for one request; filled here and handed to the browser. */
export function serverQueryClient() {
  return new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } });
}

/** The site's public address, for links in metadata and the sitemap. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:8080').replace(/\/$/, '');

/** Safe JSON for a <script type="application/ld+json"> tag. */
export function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, '\\u003c') };
}

/** Plain-text summary for meta descriptions. */
export function summary(text: string | null | undefined, max = 160) {
  const t = (text ?? '').replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}
