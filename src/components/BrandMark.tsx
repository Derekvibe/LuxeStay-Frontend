'use client';

import { useSettings } from '@/contexts/SettingsContext';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { thumb } from '@/lib/images';

/** The hotel's logo, or its name set in the display face when no logo is uploaded. */
export const BrandMark = ({ className, light = false }: { className?: string; light?: boolean }) => {
  const { settings } = useSettings();
  return (
    <Link href="/" className={cn('flex items-center gap-2.5 min-w-0', className)} aria-label={`${settings.name} home`}>
      {settings.logoUrl ? (
        <img {...thumb(settings.logoUrl, 36)} alt="" className="h-9 w-9 rounded-md object-contain" />
      ) : (
        <span
          aria-hidden
          className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-primary font-display text-lg font-semibold text-primary-foreground"
        >
          {settings.name.trim().charAt(0).toUpperCase() || 'H'}
        </span>
      )}
      <span
        className={cn(
          'truncate font-display text-xl font-semibold tracking-tight',
          light ? 'text-white' : 'text-foreground',
        )}
      >
        {settings.name}
      </span>
    </Link>
  );
};
