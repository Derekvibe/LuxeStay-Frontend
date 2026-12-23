import type { Branch } from './types';

/**
 * Where a branch is, in a few words for menus: "Lekki" or "Ikeja, Lagos".
 * Leaves out parts already in the branch's name ("Lekki" branch in Lekki).
 */
export function shortPlace(b: Pick<Branch, 'name' | 'city' | 'state'>) {
  const same = (a?: string | null) => !!a && b.name.toLowerCase().includes(a.toLowerCase());
  const city = b.city && !same(b.city) ? b.city : null;
  return city ?? (b.state && !same(b.state) ? b.state : '');
}

/** The heading branches are grouped under in the location picker. */
export const placeGroup = (b: Pick<Branch, 'state' | 'countryName'>) => b.state ?? b.countryName ?? 'Other';
