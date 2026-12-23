'use client';

import { BedDouble, Maximize2, Users } from 'lucide-react';
import Link from 'next/link';
import { formatMoney } from '@/lib/api';
import { toQuery, type StaySearch } from '@/lib/queries';
import type { Room } from '@/lib/types';
import { cn } from '@/lib/utils';
import { responsive } from '@/lib/images';

export const RoomCard = ({ room, search = {} }: { room: Room; search?: StaySearch }) => {
  const a = room.availability;
  const soldOut = a ? !a.available : room.totalUnits === 0;
  const href = `/rooms/${room.slug}${toQuery(search)}`;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border bg-card shadow-card transition-shadow hover:shadow-luxury">
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <img
          {...responsive(room.imageUrl, 'grid3')}
          alt=""
          loading="lazy"
          decoding="async"
          className={cn('h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]', soldOut && 'grayscale-[40%]')}
        />
        {a && (
          <span
            className={cn(
              'absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm',
              soldOut ? 'bg-background/95 text-foreground' : a.unitsLeft <= 2 ? 'bg-accent text-accent-foreground' : 'bg-background/95 text-foreground',
            )}
          >
            {soldOut ? 'Sold out for these dates' : a.unitsLeft <= 2 ? `Only ${a.unitsLeft} left` : 'Available'}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div>
          <h3 className="text-xl font-semibold">
            <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none">
              {room.name}
            </Link>
          </h3>
          <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{room.description}</p>
        </div>

        <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          <li className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5" aria-hidden />Up to {room.capacity}</li>
          {room.bedType && <li className="flex items-center gap-1.5"><BedDouble className="h-3.5 w-3.5" aria-hidden />{room.bedType}</li>}
          {room.sizeSqm && <li className="flex items-center gap-1.5"><Maximize2 className="h-3.5 w-3.5" aria-hidden />{room.sizeSqm} m²</li>}
        </ul>

        <div className="mt-auto flex items-end justify-between border-t pt-4">
          <div>
            <p className="text-lg font-semibold tabular-nums">
              {formatMoney(room.pricePerNight, room.currency)}
              <span className="text-sm font-normal text-muted-foreground"> / night</span>
            </p>
            {a && !soldOut && (
              <p className="text-xs text-muted-foreground tabular-nums">
                {formatMoney(a.totalPrice, room.currency)} for {a.nights} {a.nights === 1 ? 'night' : 'nights'}
              </p>
            )}
          </div>
          <span className="text-sm font-medium text-primary group-hover:underline underline-offset-4" aria-hidden>
            {soldOut ? 'View room' : 'View & book'} →
          </span>
        </div>
      </div>
    </article>
  );
};
