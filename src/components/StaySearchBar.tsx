'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarDays, Search, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { addDaysIso, isoDay, toQuery, type StaySearch } from '@/lib/queries';
import { cn } from '@/lib/utils';

/**
 * Date + guests search. Native date inputs keep it accessible and mobile
 * friendly without a heavy calendar widget.
 */
export const StaySearchBar = ({
  initial = {},
  onSearch,
  className,
  compact = false,
}: {
  initial?: StaySearch;
  onSearch?: (s: Required<Omit<StaySearch, 'branch'>>) => void;
  className?: string;
  compact?: boolean;
}) => {
  const router = useRouter();
  const navigate = (href: string) => router.push(href);
  const today = isoDay();
  const [checkIn, setCheckIn] = useState(initial.checkIn ?? isoDay(1));
  const [checkOut, setCheckOut] = useState(initial.checkOut ?? isoDay(3));
  const [guests, setGuests] = useState(initial.guests ?? 2);
  const invalid = checkOut <= checkIn;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (invalid) return;
    const s = { checkIn, checkOut, guests };
    if (onSearch) onSearch(s);
    else navigate(`/rooms${toQuery(s)}`);
  };

  const field = 'flex flex-col gap-1 rounded-lg px-4 py-2.5 text-left transition-colors hover:bg-muted/60 focus-within:bg-muted/60';
  const label = 'flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground';
  const input = 'w-full bg-transparent text-sm font-medium text-foreground outline-none [color-scheme:light] dark:[color-scheme:dark]';

  return (
    <form
      onSubmit={submit}
      className={cn(
        'grid gap-1 rounded-xl border bg-card p-2 text-card-foreground shadow-luxury',
        compact ? 'md:grid-cols-[1fr_1fr_0.8fr_auto]' : 'md:grid-cols-[1fr_1fr_0.8fr_auto]',
        className,
      )}
      aria-label="Search availability"
    >
      <label className={field}>
        <span className={label}>
          <CalendarDays className="h-3.5 w-3.5" aria-hidden /> Check in
        </span>
        <input
          type="date"
          className={input}
          value={checkIn}
          min={today}
          required
          onChange={(e) => {
            const v = e.target.value;
            setCheckIn(v);
            if (v && checkOut <= v) setCheckOut(addDaysIso(v, 1));
          }}
        />
      </label>
      <label className={field}>
        <span className={label}>
          <CalendarDays className="h-3.5 w-3.5" aria-hidden /> Check out
        </span>
        <input
          type="date"
          className={input}
          value={checkOut}
          min={checkIn ? addDaysIso(checkIn, 1) : today}
          required
          aria-invalid={invalid}
          onChange={(e) => setCheckOut(e.target.value)}
        />
      </label>
      <label className={field}>
        <span className={label}>
          <Users className="h-3.5 w-3.5" aria-hidden /> Guests
        </span>
        <select
          className={cn(input, 'cursor-pointer')}
          value={guests}
          onChange={(e) => setGuests(Number(e.target.value))}
        >
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n} {n === 1 ? 'guest' : 'guests'}
            </option>
          ))}
        </select>
      </label>
      <Button type="submit" size="lg" className="h-auto min-h-12 gap-2 px-6" disabled={invalid}>
        <Search className="h-4 w-4" aria-hidden />
        {compact ? 'Update' : 'Check availability'}
      </Button>
    </form>
  );
};
