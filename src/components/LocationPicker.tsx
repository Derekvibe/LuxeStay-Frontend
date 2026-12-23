'use client';

import { useEffect } from 'react';
import { MapPin } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useSettings } from '@/contexts/SettingsContext';
import { useCurrentStay } from '@/lib/queries';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select';
import { placeGroup, shortPlace } from '@/lib/place';
import type { Branch } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Lets guests choose which location they're looking at. Hidden when the
 * company has one location. A checked-in guest is kept on their hotel, so the
 * menu and room service are the right ones.
 */
export function LocationPicker({ className }: { className?: string }) {
  const { branches, branch, setBranch, multiLocation } = useSettings();
  const { isAuthenticated } = useAuth();
  const { stay } = useCurrentStay(isAuthenticated);
  const staySlug = stay?.branch?.slug;

  useEffect(() => {
    if (staySlug && staySlug !== branch?.slug) setBranch(staySlug);
  }, [staySlug, branch?.slug, setBranch]);

  if (!multiLocation || !branch) return null;
  // Grouped by state (or country) once branches are in more than one.
  const groups: [string, Branch[]][] = [];
  for (const b of branches) {
    const label = placeGroup(b);
    const found = groups.find(([l]) => l === label);
    if (found) found[1].push(b);
    else groups.push([label, [b]]);
  }
  const item = (b: Branch) => {
    const where = shortPlace(b);
    return (
      <SelectItem key={b.id} value={b.slug}>
        {b.name}
        {where ? `, ${where}` : ''}
      </SelectItem>
    );
  };
  return (
    <Select value={branch.slug} onValueChange={setBranch} disabled={!!staySlug}>
      <SelectTrigger className={cn('h-9 w-auto gap-2 border-dashed', className)} aria-label="Location">
        <MapPin className="h-4 w-4 text-muted-foreground" aria-hidden />
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {groups.length > 1
          ? groups.map(([label, list]) => (
              <SelectGroup key={label}>
                <SelectLabel>{label}</SelectLabel>
                {list.map(item)}
              </SelectGroup>
            ))
          : branches.map(item)}
      </SelectContent>
    </Select>
  );
}
