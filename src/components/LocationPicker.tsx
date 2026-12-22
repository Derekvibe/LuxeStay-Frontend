'use client';

import { useEffect } from 'react';
import { MapPin } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useSettings } from '@/contexts/SettingsContext';
import { useCurrentStay } from '@/lib/queries';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
  return (
    <Select value={branch.slug} onValueChange={setBranch} disabled={!!staySlug}>
      <SelectTrigger className={cn('h-9 w-auto gap-2 border-dashed', className)} aria-label="Location">
        <MapPin className="h-4 w-4 text-muted-foreground" aria-hidden />
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {branches.map((b) => (
          <SelectItem key={b.id} value={b.slug}>
            {b.name}
            {b.city && b.city !== b.name ? `, ${b.city}` : ''}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
