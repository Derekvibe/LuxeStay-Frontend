'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CalendarDays, Clock, Lock, Minus, Plus, Sofa, Users, UtensilsCrossed, Wine } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { PageHeader } from '@/components/PageHeader';
import { useAuth } from '@/contexts/AuthContext';
import { useSettings } from '@/contexts/SettingsContext';
import {
  addDaysIso,
  formatDate,
  isoDay,
  useCreateReservation,
  useCurrentTable,
  useLoungeAvailability,
  useLoungeSpaces,
} from '@/lib/queries';
import { ApiRequestError, formatMoney } from '@/lib/api';
import { startCheckout } from '@/lib/checkout';
import { useToast } from '@/hooks/use-toast';
import type { LoungeSpace } from '@/lib/types';
import { cn } from '@/lib/utils';
import { responsive } from '@/lib/images';

/** How far ahead guests may reserve (the API enforces the same limit). */
const MAX_DAYS_AHEAD = 90;

const fieldInput =
  'mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm [color-scheme:light] dark:[color-scheme:dark] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

const largestParty = (s: LoungeSpace) => Math.min(s.maxPartySize, s.capacity);

const hours = (s: LoungeSpace) => `${s.openingTime} – ${s.closingTime}`;

/** One line telling the guest what reserving costs. */
export function priceLine(s: LoungeSpace) {
  const p = formatMoney(s.price, s.currency);
  if (s.pricing === 'DEPOSIT') return `${p} deposit per person, taken off your bill`;
  if (s.pricing === 'HIRE_FEE') return `${p} to hire the space`;
  return 'Free to reserve';
}

/** What happens when the guest presses "Reserve". */
function whatHappens(s: LoungeSpace, partySize: number) {
  const due = s.pricing === 'DEPOSIT' ? s.price * partySize : s.pricing === 'HIRE_FEE' ? s.price : 0;
  const amount = formatMoney(due, s.currency);
  if (s.kind === 'PRIVATE') {
    return due > 0
      ? `Your request goes to the hotel. Once they approve it you have 48 hours to pay ${amount} online to confirm.`
      : 'Your request goes to the hotel. We’ll confirm it here and by email once they approve it.';
  }
  if (due > 0) return `Pay ${amount} online now to confirm.${s.pricing === 'DEPOSIT' ? ' It comes off your bill on the day.' : ''}`;
  return 'Your table is confirmed straight away.';
}

const SpaceCard = ({ space, onReserve }: { space: LoungeSpace; onReserve: () => void }) => (
  <article className="flex flex-col overflow-hidden rounded-xl border bg-card shadow-card">
    {space.imageUrl ? (
      <img {...responsive(space.imageUrl, 'grid2')} alt="" loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover" />
    ) : (
      <div className="grid aspect-[16/10] place-items-center bg-muted" aria-hidden>
        <Sofa className="h-10 w-10 text-muted-foreground" />
      </div>
    )}
    <div className="flex flex-1 flex-col gap-3 p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-xl font-semibold">{space.name}</h2>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
          {space.kind === 'PRIVATE' ? <><Lock className="h-3 w-3" aria-hidden />Private hire</> : <><Wine className="h-3 w-3" aria-hidden />Tables</>}
        </span>
      </div>
      {space.description && <p className="text-sm text-muted-foreground">{space.description}</p>}
      <dl className="grid gap-1.5 text-sm">
        <div className="flex items-center gap-2"><Clock className="h-4 w-4 text-muted-foreground" aria-hidden /><dt className="sr-only">Opening hours</dt><dd>{hours(space)} · {space.durationMinutes / 60} h per sitting</dd></div>
        <div className="flex items-center gap-2"><Users className="h-4 w-4 text-muted-foreground" aria-hidden /><dt className="sr-only">Party size</dt><dd>{space.minPartySize === largestParty(space) ? `${space.minPartySize} guests` : `${space.minPartySize}–${largestParty(space)} guests`}</dd></div>
      </dl>
      <p className="text-sm font-medium">{priceLine(space)}</p>
      <Button className="mt-auto" onClick={onReserve}>{space.kind === 'PRIVATE' ? 'Request to book' : 'Reserve a table'}</Button>
    </div>
  </article>
);

const ReserveSheet = ({ space, onClose }: { space: LoungeSpace | null; onClose: () => void }) => {
  const { isAuthenticated, user } = useAuth();
  const router = useRouter();
  const navigate = (href: string) => router.push(href);
  const { toast } = useToast();
  const create = useCreateReservation();
  const [date, setDate] = useState(isoDay());
  const [party, setParty] = useState(2);
  const [time, setTime] = useState<string | null>(null);
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [occasion, setOccasion] = useState('');
  const [notes, setNotes] = useState('');

  const min = space?.minPartySize ?? 1;
  const max = space ? largestParty(space) : 1;
  const partySize = Math.min(max, Math.max(min, party));
  const slots = useLoungeAvailability(space?.id, date, partySize);
  const slotError = slots.error instanceof ApiRequestError ? slots.error.message : null;
  const open = slots.data?.filter((s) => s.available) ?? [];
  const chosen = time && open.some((s) => s.time === time) ? time : null;

  const reserve = async () => {
    if (!space || !chosen) return;
    if (!isAuthenticated) {
      navigate(`/auth?from=${encodeURIComponent(`/lounge?space=${space.slug}`)}`);
      return;
    }
    try {
      const { reservation, payment } = await create.mutateAsync({
        spaceId: space.id,
        date,
        time: chosen,
        partySize,
        phone: phone.trim() || undefined,
        occasion: occasion.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      onClose();
      if (payment) {
        startCheckout(payment, navigate);
        return;
      }
      toast({
        title: reservation.status === 'REQUESTED' ? 'Request sent' : 'Reservation confirmed',
        description: `Your reference is ${reservation.reference}.`,
      });
      navigate(`/bookings?tab=lounge&highlight=${reservation.reference}`);
    } catch (err) {
      toast({
        title: 'Could not reserve',
        description: err instanceof ApiRequestError ? err.message : 'Please try again.',
        variant: 'destructive',
      });
      slots.refetch();
    }
  };

  return (
    <Sheet open={!!space} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="flex w-full flex-col sm:max-w-md">
        {space && (
          <>
            <SheetHeader>
              <SheetTitle className="font-display text-2xl">{space.name}</SheetTitle>
              <SheetDescription>{priceLine(space)}</SheetDescription>
            </SheetHeader>

            <div className="-mx-6 flex-1 space-y-5 overflow-y-auto px-6 py-2">
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm font-medium">
                  Date
                  <input
                    type="date"
                    className={fieldInput}
                    value={date}
                    min={isoDay()}
                    max={addDaysIso(isoDay(), MAX_DAYS_AHEAD)}
                    onChange={(e) => {
                      setDate(e.target.value);
                      setTime(null);
                    }}
                  />
                </label>
                <div className="text-sm font-medium">
                  <span id="party-label">Guests</span>
                  <div className="mt-1 flex items-center gap-1" role="group" aria-labelledby="party-label">
                    <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => setParty(partySize - 1)} disabled={partySize <= min} aria-label="One fewer guest">
                      <Minus className="h-3.5 w-3.5" />
                    </Button>
                    <span className="w-10 text-center tabular-nums" aria-live="polite">{partySize}</span>
                    <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => setParty(partySize + 1)} disabled={partySize >= max} aria-label="One more guest">
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>

              <fieldset>
                <legend className="text-sm font-medium">Time</legend>
                {slots.isLoading ? (
                  <div className="mt-2 grid grid-cols-4 gap-2">{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <Skeleton key={i} className="h-9 rounded-md" />)}</div>
                ) : slotError ? (
                  <p className="mt-2 text-sm text-muted-foreground">{slotError}</p>
                ) : !open.length ? (
                  <p className="mt-2 rounded-md bg-muted p-3 text-sm text-muted-foreground">Nothing free for {partySize} on {formatDate(date)}. Try another day or a smaller party.</p>
                ) : (
                  <div className="mt-2 grid grid-cols-4 gap-2">
                    {slots.data!.map((s) => (
                      <Button
                        key={s.startMinute}
                        type="button"
                        size="sm"
                        variant={chosen === s.time ? 'default' : 'outline'}
                        disabled={!s.available}
                        aria-pressed={chosen === s.time}
                        className={cn('tabular-nums', !s.available && 'line-through')}
                        onClick={() => setTime(s.time)}
                      >
                        {s.time}
                      </Button>
                    ))}
                  </div>
                )}
                <p className="mt-2 text-xs text-muted-foreground">Each sitting is {space.durationMinutes / 60} hours. Times are local to the hotel.</p>
              </fieldset>

              <div className="space-y-2">
                <Label htmlFor="res-phone">Phone number</Label>
                <Input id="res-phone" type="tel" value={phone} maxLength={40} onChange={(e) => setPhone(e.target.value)} placeholder="So the host can reach you" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="res-occasion">Occasion <span className="font-normal text-muted-foreground">(optional)</span></Label>
                <Input id="res-occasion" value={occasion} maxLength={80} onChange={(e) => setOccasion(e.target.value)} placeholder="Birthday, business dinner…" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="res-notes">Notes <span className="font-normal text-muted-foreground">(optional)</span></Label>
                <Textarea id="res-notes" value={notes} maxLength={500} rows={2} onChange={(e) => setNotes(e.target.value)} placeholder="Allergies, high chair, seating preference…" />
              </div>
              {space.terms && <p className="rounded-md bg-muted/60 p-3 text-xs text-muted-foreground">{space.terms}</p>}
            </div>

            <SheetFooter className="flex-col gap-3 border-t pt-4 sm:flex-col sm:space-x-0">
              <p className="text-sm text-muted-foreground">{whatHappens(space, partySize)}</p>
              <Button size="lg" onClick={reserve} disabled={create.isPending || (isAuthenticated && !chosen)}>
                {create.isPending
                  ? 'Reserving…'
                  : !isAuthenticated
                    ? 'Sign in to reserve'
                    : !chosen
                      ? 'Choose a time'
                      : `${space.kind === 'PRIVATE' ? 'Send request' : 'Reserve'} · ${formatDate(date, { year: undefined })}, ${chosen}`}
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
};

const Lounge = () => {
  const { branch } = useSettings();
  const { isAuthenticated } = useAuth();
  const params = useSearchParams();
  const router = useRouter();
  const spaces = useLoungeSpaces(branch?.slug);
  const { table } = useCurrentTable(isAuthenticated);
  const [picked, setPicked] = useState<string | null>(null);

  // ?space=slug (e.g. coming back from signing in) opens that space straight away.
  const fromUrl = params.get('space');
  const selected = useMemo(
    () => spaces.data?.find((s) => s.slug === (picked ?? fromUrl)) ?? null,
    [spaces.data, picked, fromUrl],
  );

  const close = () => {
    setPicked(null);
    if (fromUrl) router.replace('/lounge', { scroll: false });
  };

  return (
    <>
      <PageHeader
        eyebrow="The lounge"
        title="Eat, drink, stay a while"
        description="You don’t need a room to join us. Reserve a table for a meal or drinks, or hire a private space for your group."
      >
        {table && (
          <div className="inline-flex flex-wrap items-center gap-3 rounded-lg border bg-card px-4 py-3 text-sm">
            <UtensilsCrossed className="h-4 w-4 text-primary" aria-hidden />
            <span>
              You’re seated{table.tableLabel ? <> at <span className="font-semibold">table {table.tableLabel}</span></> : null} in {table.space?.name ?? 'the lounge'}.
            </span>
            <Button asChild size="sm" variant="secondary"><Link href="/dining">Order from the menu</Link></Button>
          </div>
        )}
      </PageHeader>

      <section className="container mx-auto px-4 py-10">
        {spaces.isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-96 rounded-xl" />)}</div>
        ) : spaces.error ? (
          <div className="rounded-xl border p-10 text-center">
            <p className="font-medium">Couldn’t load the lounge</p>
            <Button className="mt-4" variant="outline" onClick={() => spaces.refetch()}>Try again</Button>
          </div>
        ) : !spaces.data?.length ? (
          <div className="rounded-xl border border-dashed p-12 text-center text-muted-foreground">
            {branch ? `${branch.name} doesn’t take lounge reservations online yet.` : 'Lounge reservations aren’t open yet.'}
          </div>
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {spaces.data.map((s) => <SpaceCard key={s.id} space={s} onReserve={() => setPicked(s.slug)} />)}
            </div>
            <div className="mt-10 grid gap-4 rounded-xl border bg-muted/40 p-6 text-sm md:grid-cols-3">
              <p className="flex gap-3"><CalendarDays className="h-5 w-5 shrink-0 text-primary" aria-hidden />Book up to {MAX_DAYS_AHEAD} days ahead. You can cancel any time before your reservation from My bookings.</p>
              <p className="flex gap-3"><UtensilsCrossed className="h-5 w-5 shrink-0 text-primary" aria-hidden />Once the host seats you, order from the menu on your phone. Everything goes on one table bill.</p>
              <p className="flex gap-3"><Lock className="h-5 w-5 shrink-0 text-primary" aria-hidden />Private spaces are booked on request. The hotel confirms them before anything is charged.</p>
            </div>
          </>
        )}
      </section>

      <ReserveSheet key={selected?.id ?? 'none'} space={selected} onClose={close} />
    </>
  );
};

export default Lounge;
