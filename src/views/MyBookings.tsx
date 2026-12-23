'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CalendarDays, DoorOpen, Hash, Receipt, Users, UtensilsCrossed } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { PageHeader } from '@/components/PageHeader';
import { ReservationCard } from '@/components/ReservationCard';
import { BookingStatusBadge, PaymentStateBadge } from '@/components/StatusBadge';
import { useSettings } from '@/contexts/SettingsContext';
import { formatDate, formatTime, isoDay, useCancelBooking, useMyBookings, useMyReservations, usePayBooking } from '@/lib/queries';
import { ApiRequestError, formatMoney } from '@/lib/api';
import { startCheckout } from '@/lib/checkout';
import { useToast } from '@/hooks/use-toast';
import type { Booking } from '@/lib/types';
import { cn } from '@/lib/utils';
import { responsive } from '@/lib/images';

const BookingCard = ({ booking, highlight }: { booking: Booking; highlight: boolean }) => {
  const { settings, multiLocation } = useSettings();
  const router = useRouter();
  const navigate = (href: string) => router.push(href);
  const { toast } = useToast();
  const pay = usePayBooking();
  const cancel = useCancelBooking();
  const f = booking.folio;

  const active = ['PENDING', 'CONFIRMED', 'CHECKED_IN'].includes(booking.status);
  const canPay = active && settings.payments.online && !!f && f.balance > 0;
  const canCancel = ['PENDING', 'CONFIRMED'].includes(booking.status) && booking.checkIn > isoDay();
  const inHouse = booking.status === 'CHECKED_IN';

  const onPay = () =>
    pay.mutate(booking.id, {
      onSuccess: (payment) => startCheckout(payment, navigate),
      onError: (err) => toast({ title: 'Could not start payment', description: err instanceof ApiRequestError ? err.message : 'Please try again.', variant: 'destructive' }),
    });

  const onCancel = () =>
    cancel.mutate(booking.id, {
      onSuccess: () => toast({ title: 'Booking cancelled', description: booking.reference }),
      onError: (err) => toast({ title: 'Could not cancel', description: err instanceof ApiRequestError ? err.message : 'Please try again.', variant: 'destructive' }),
    });

  return (
    <article
      id={`booking-${booking.reference}`}
      className={cn('overflow-hidden rounded-xl border bg-card shadow-card', highlight && 'ring-2 ring-primary')}
    >
      <div className="grid md:grid-cols-[240px_1fr]">
        {booking.room?.imageUrl && (
          <img {...responsive(booking.room.imageUrl, 'grid2')} sizes="(min-width: 768px) 240px, 100vw" alt="" loading="lazy" decoding="async" className="h-44 w-full object-cover md:h-full" />
        )}
        <div className="flex flex-col gap-4 p-5 md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">{booking.room?.name ?? 'Room'}</h2>
              <p className="mt-0.5 flex items-center gap-1 font-mono text-xs text-muted-foreground"><Hash className="h-3 w-3" aria-hidden />{booking.reference}{booking.branch && multiLocation ? <span className="font-sans"> · {booking.branch.name}</span> : null}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <BookingStatusBadge status={booking.status} />
              {booking.paymentState && booking.status !== 'CANCELLED' && <PaymentStateBadge state={booking.paymentState} />}
            </div>
          </div>

          <dl className="grid gap-3 text-sm sm:grid-cols-3">
            <div className="flex gap-2"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden /><div><dt className="sr-only">Dates</dt><dd>{formatDate(booking.checkIn, { year: undefined })} → {formatDate(booking.checkOut, { year: undefined })}</dd><dd className="text-xs text-muted-foreground">{booking.nights} {booking.nights === 1 ? 'night' : 'nights'}</dd></div></div>
            <div className="flex gap-2"><Users className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden /><div><dt className="sr-only">Guests</dt><dd>{booking.guests} {booking.guests === 1 ? 'guest' : 'guests'}</dd></div></div>
            <div className="flex gap-2"><DoorOpen className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden /><div><dt className="sr-only">Room</dt><dd>{booking.roomNumber ? `Room ${booking.roomNumber}` : 'Room assigned at check-in'}</dd></div></div>
          </dl>

          {booking.status === 'PENDING' && booking.holdExpiresAt && (
            <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
              Complete payment by {formatTime(booking.holdExpiresAt)} to keep this room.
            </p>
          )}
          {booking.status === 'CANCELLED' && booking.cancelReason && (
            <p className="text-sm text-muted-foreground">{booking.cancelReason}</p>
          )}

          {f && booking.status !== 'CANCELLED' && (
            <Collapsible>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <div>
                  <p className="text-xs text-muted-foreground">{f.balance > 0 ? 'Balance due' : f.balance < 0 ? 'In credit' : 'Total'}</p>
                  <p className="text-xl font-semibold tabular-nums">{formatMoney(f.balance !== 0 ? Math.abs(f.balance) : f.charges, booking.currency)}</p>
                </div>
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-2"><Receipt className="h-4 w-4" />View bill</Button>
                </CollapsibleTrigger>
              </div>
              <CollapsibleContent>
                <dl className="mt-3 space-y-1.5 rounded-lg bg-muted/60 p-4 text-sm">
                  <div className="flex justify-between"><dt>Room · {booking.nights} × {formatMoney(booking.pricePerNight, booking.currency)}</dt><dd className="tabular-nums">{formatMoney(f.room, booking.currency)}</dd></div>
                  {f.roomService > 0 && <div className="flex justify-between"><dt>Room service charged to room</dt><dd className="tabular-nums">{formatMoney(f.roomService, booking.currency)}</dd></div>}
                  <div className="flex justify-between border-t pt-1.5 font-medium"><dt>Total charges</dt><dd className="tabular-nums">{formatMoney(f.charges, booking.currency)}</dd></div>
                  {f.paid > 0 && <div className="flex justify-between text-muted-foreground"><dt>Paid</dt><dd className="tabular-nums">−{formatMoney(f.paid, booking.currency)}</dd></div>}
                  {f.refunded > 0 && <div className="flex justify-between text-muted-foreground"><dt>Refunded</dt><dd className="tabular-nums">{formatMoney(f.refunded, booking.currency)}</dd></div>}
                  <div className="flex justify-between border-t pt-1.5 font-semibold"><dt>Balance</dt><dd className="tabular-nums">{formatMoney(f.balance, booking.currency)}</dd></div>
                </dl>
              </CollapsibleContent>
            </Collapsible>
          )}

          {(canPay || canCancel || inHouse) && (
            <div className="flex flex-wrap gap-2">
              {canPay && (
                <Button onClick={onPay} disabled={pay.isPending}>
                  {pay.isPending ? 'Starting…' : booking.status === 'PENDING' ? 'Complete payment' : `Pay ${formatMoney(f!.balance, booking.currency)} now`}
                </Button>
              )}
              {inHouse && settings.roomServiceEnabled && (
                <Button asChild variant="secondary" className="gap-2"><Link href="/dining"><UtensilsCrossed className="h-4 w-4" />Order room service</Link></Button>
              )}
              {canCancel && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" className="text-destructive hover:text-destructive" disabled={cancel.isPending}>Cancel booking</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
                      <AlertDialogDescription>
                        {booking.room?.name}, {formatDate(booking.checkIn)}. This can’t be undone.
                        {f && f.paid > 0 ? ' Any refund is handled by the hotel under its cancellation policy.' : ''}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Keep booking</AlertDialogCancel>
                      <AlertDialogAction onClick={onCancel} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Cancel booking</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
};

const MyBookings = () => {
  const params = useSearchParams();
  const highlight = params.get('highlight');
  const { branches } = useSettings();
  const { data: bookings, isLoading, error, refetch } = useMyBookings();
  const reservations = useMyReservations();
  const lounge = reservations.data ?? [];
  const showLounge = lounge.length > 0 || branches.some((b) => b.hasLounge);

  useEffect(() => {
    if (highlight && bookings && reservations.data) document.getElementById(`booking-${highlight}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [highlight, bookings, reservations.data]);

  const current = (bookings ?? []).filter((b) => ['PENDING', 'CONFIRMED', 'CHECKED_IN'].includes(b.status)).sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  const past = (bookings ?? []).filter((b) => b.status === 'CHECKED_OUT');
  const cancelled = (bookings ?? []).filter((b) => b.status === 'CANCELLED');

  // Upcoming and seated first (soonest first), then the rest (newest first).
  const liveLounge = lounge.filter((r) => ['REQUESTED', 'PENDING_PAYMENT', 'CONFIRMED', 'SEATED'].includes(r.status)).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const pastLounge = lounge.filter((r) => !liveLounge.includes(r));

  const list = (items: Booking[], empty: string) =>
    items.length ? (
      <div className="space-y-5">{items.map((b) => <BookingCard key={b.id} booking={b} highlight={b.reference === highlight} />)}</div>
    ) : (
      <div className="rounded-xl border border-dashed p-12 text-center">
        <p className="text-muted-foreground">{empty}</p>
        <Button asChild className="mt-4"><Link href="/rooms">Browse rooms</Link></Button>
      </div>
    );

  return (
    <>
      <PageHeader eyebrow="Your account" title="My bookings" description="Your reservations, bills and payments in one place." />
      <section className="container mx-auto max-w-5xl px-4 py-10">
        {error ? (
          <div className="rounded-xl border p-10 text-center">
            <p className="font-medium">Couldn’t load your bookings</p>
            <Button className="mt-4" variant="outline" onClick={() => refetch()}>Try again</Button>
          </div>
        ) : isLoading ? (
          <div className="space-y-5">{[0, 1].map((i) => <Skeleton key={i} className="h-56 rounded-xl" />)}</div>
        ) : (
          <Tabs defaultValue={params.get('tab') === 'lounge' && showLounge ? 'lounge' : 'current'}>
            <TabsList className="mb-6">
              <TabsTrigger value="current">Current & upcoming ({current.length})</TabsTrigger>
              <TabsTrigger value="past">Past ({past.length})</TabsTrigger>
              <TabsTrigger value="cancelled">Cancelled ({cancelled.length})</TabsTrigger>
              {showLounge && <TabsTrigger value="lounge">Lounge ({liveLounge.length})</TabsTrigger>}
            </TabsList>
            <TabsContent value="current">{list(current, 'No upcoming stays yet.')}</TabsContent>
            <TabsContent value="past">{list(past, 'No past stays.')}</TabsContent>
            <TabsContent value="cancelled">{list(cancelled, 'No cancelled bookings.')}</TabsContent>
            {showLounge && (
              <TabsContent value="lounge">
                {reservations.isLoading ? (
                  <Skeleton className="h-48 rounded-xl" />
                ) : !lounge.length ? (
                  <div className="rounded-xl border border-dashed p-12 text-center">
                    <p className="text-muted-foreground">No lounge reservations yet.</p>
                    <Button asChild className="mt-4"><Link href="/lounge">Reserve a table</Link></Button>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {[...liveLounge, ...pastLounge].map((r) => <ReservationCard key={r.id} reservation={r} highlight={r.reference === highlight} />)}
                    <Button asChild variant="outline"><Link href="/lounge">Make another reservation</Link></Button>
                  </div>
                )}
              </TabsContent>
            )}
          </Tabs>
        )}
      </section>
    </>
  );
};

export default MyBookings;
