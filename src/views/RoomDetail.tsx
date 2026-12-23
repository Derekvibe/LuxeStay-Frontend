'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { ArrowLeft, BedDouble, Check, Loader2, Maximize2, ShieldCheck, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useAuth } from '@/contexts/AuthContext';
import { useSettings } from '@/contexts/SettingsContext';
import { addDaysIso, isoDay, useCreateBooking, useQuote, useRoom } from '@/lib/queries';
import { ApiRequestError, formatMoney } from '@/lib/api';
import { startCheckout } from '@/lib/checkout';
import { useToast } from '@/hooks/use-toast';
import type { BookingPaymentMethod } from '@/lib/types';
import { cn } from '@/lib/utils';
import NotFound from './NotFound';
import { responsive, thumb } from '@/lib/images';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

const RoomDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const params = useSearchParams();
  const { data: room, isLoading, error } = useRoom(slug);
  const { settings, branch, setBranch } = useSettings();
  const { isAuthenticated } = useAuth();
  // A room belongs to one location: show that location's times and policies.
  const roomBranch = room?.branch?.slug;
  useEffect(() => {
    if (roomBranch && roomBranch !== branch?.slug) setBranch(roomBranch);
  }, [roomBranch, branch?.slug, setBranch]);
  const router = useRouter();
  const navigate = (href: string) => router.push(href);
  const { toast } = useToast();
  const createBooking = useCreateBooking();

  const pIn = params.get('checkIn');
  const pOut = params.get('checkOut');
  const [checkIn, setCheckIn] = useState(pIn && DATE.test(pIn) ? pIn : isoDay(1));
  const [checkOut, setCheckOut] = useState(pOut && DATE.test(pOut) ? pOut : isoDay(3));
  const [guests, setGuests] = useState(Math.max(1, Number(params.get('guests')) || 2));
  const [requests, setRequests] = useState('');
  const { online, payAtHotel } = settings.payments;
  const methods = useMemo<BookingPaymentMethod[]>(
    () => [...(online ? (['ONLINE'] as const) : []), ...(payAtHotel ? (['PAY_AT_HOTEL'] as const) : [])],
    [online, payAtHotel],
  );
  // Derived, so the default follows the hotel's settings once they load.
  const [chosen, setMethod] = useState<BookingPaymentMethod | null>(null);
  const method: BookingPaymentMethod = chosen && methods.includes(chosen) ? chosen : (methods[0] ?? 'PAY_AT_HOTEL');
  const [activeImage, setActiveImage] = useState(0);

  // Keep the URL in step so the selection survives sign-in and sharing
  // (without asking the server for the page again).
  useEffect(() => {
    const q = new URLSearchParams({ checkIn, checkOut, guests: String(guests) });
    window.history.replaceState(null, '', `${window.location.pathname}?${q}`);
  }, [checkIn, checkOut, guests]);

  const quote = useQuote(room?.id, checkIn, checkOut, guests);

  if (isLoading) {
    return (
      <div className="container mx-auto grid gap-8 px-4 py-10 lg:grid-cols-[1fr_400px]">
        <Skeleton className="aspect-[16/10] rounded-xl" />
        <Skeleton className="h-[32rem] rounded-xl" />
      </div>
    );
  }
  if (error || !room) return <NotFound />;

  const images = [room.imageUrl, ...room.gallery.filter((g) => g !== room.imageUrl)];
  const tooMany = guests > room.capacity;
  const invalidDates = checkOut <= checkIn;
  const q = quote.data;
  const quoteError = quote.error instanceof ApiRequestError ? quote.error.message : null;
  const canBook = !!q?.available && !tooMany && !invalidDates && methods.length > 0;

  const book = async () => {
    if (!isAuthenticated) {
      const from = `${window.location.pathname}?${new URLSearchParams({ checkIn, checkOut, guests: String(guests) })}`;
      navigate(`/auth?from=${encodeURIComponent(from)}`);
      return;
    }
    try {
      const { booking, payment } = await createBooking.mutateAsync({
        roomId: room.id,
        checkIn,
        checkOut,
        guests,
        paymentMethod: method,
        specialRequests: requests.trim() || undefined,
      });
      if (payment) {
        startCheckout(payment, navigate);
      } else {
        toast({ title: 'Booking confirmed', description: `Your reference is ${booking.reference}.` });
        navigate(`/bookings?highlight=${booking.reference}`);
      }
    } catch (err) {
      toast({
        title: 'Booking failed',
        description: err instanceof ApiRequestError ? err.message : 'Please try again.',
        variant: 'destructive',
      });
    }
  };

  const fieldInput =
    'mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm [color-scheme:light] dark:[color-scheme:dark] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

  return (
    <div className="container mx-auto px-4 py-8 md:py-10">
      <Link href={`/rooms?${new URLSearchParams({ checkIn, checkOut, guests: String(guests) })}`} className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> All rooms
      </Link>

      <div className="grid gap-10 lg:grid-cols-[1fr_400px]">
        <div className="min-w-0">
          <div className="overflow-hidden rounded-xl bg-muted">
            <img {...responsive(images[activeImage], 'detail')} alt={room.name} fetchPriority="high" className="aspect-[16/10] w-full object-cover" />
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-3 overflow-x-auto pb-1" role="tablist" aria-label="Room photos">
              {images.map((src, i) => (
                <button
                  key={src}
                  role="tab"
                  aria-selected={i === activeImage}
                  aria-label={`Photo ${i + 1}`}
                  onClick={() => setActiveImage(i)}
                  className={cn('shrink-0 overflow-hidden rounded-md ring-offset-2 ring-offset-background', i === activeImage ? 'ring-2 ring-primary' : 'opacity-70 hover:opacity-100')}
                >
                  <img {...thumb(src, 96)} alt="" loading="lazy" decoding="async" className="h-16 w-24 object-cover" />
                </button>
              ))}
            </div>
          )}

          <div className="mt-8">
            <h1 className="text-3xl font-semibold md:text-5xl">{room.name}</h1>
            <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2"><Users className="h-4 w-4" aria-hidden />Up to {room.capacity} guests</li>
              {room.bedType && <li className="flex items-center gap-2"><BedDouble className="h-4 w-4" aria-hidden />{room.bedType}</li>}
              {room.sizeSqm && <li className="flex items-center gap-2"><Maximize2 className="h-4 w-4" aria-hidden />{room.sizeSqm} m²</li>}
            </ul>
            <p className="mt-6 whitespace-pre-line text-lg leading-relaxed text-muted-foreground">{room.description}</p>
          </div>

          {room.features.length > 0 && (
            <div className="mt-10">
              <h2 className="mb-4 text-xl font-semibold">In the room</h2>
              <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {room.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />{f}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-10 grid gap-4 rounded-xl border p-5 text-sm sm:grid-cols-2">
            <div><p className="font-medium">Check-in</p><p className="text-muted-foreground">From {settings.checkInTime}</p></div>
            <div><p className="font-medium">Check-out</p><p className="text-muted-foreground">By {settings.checkOutTime}</p></div>
            {settings.cancellationPolicy && (
              <div className="sm:col-span-2"><p className="font-medium">Cancellation</p><p className="whitespace-pre-line text-muted-foreground">{settings.cancellationPolicy}</p></div>
            )}
          </div>
        </div>

        {/* Booking panel */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-xl border bg-card p-6 shadow-luxury">
            <p className="text-2xl font-semibold tabular-nums">
              {formatMoney(room.pricePerNight, room.currency)} <span className="text-base font-normal text-muted-foreground">/ night</span>
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <label className="text-xs font-medium text-muted-foreground">
                Check in
                <input type="date" className={fieldInput} value={checkIn} min={isoDay()} onChange={(e) => {
                  const v = e.target.value;
                  setCheckIn(v);
                  if (v && checkOut <= v) setCheckOut(addDaysIso(v, 1));
                }} />
              </label>
              <label className="text-xs font-medium text-muted-foreground">
                Check out
                <input type="date" className={fieldInput} value={checkOut} min={addDaysIso(checkIn, 1)} onChange={(e) => setCheckOut(e.target.value)} />
              </label>
              <label className="col-span-2 text-xs font-medium text-muted-foreground">
                Guests
                <select className={fieldInput} value={guests} onChange={(e) => setGuests(Number(e.target.value))}>
                  {Array.from({ length: Math.max(room.capacity, 1) }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>{n} {n === 1 ? 'guest' : 'guests'}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="mt-5 min-h-[5.5rem] rounded-lg bg-muted/60 p-4 text-sm" aria-live="polite">
              {invalidDates ? (
                <p className="text-destructive">Check-out must be after check-in.</p>
              ) : quote.isFetching && !q ? (
                <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Checking availability…</p>
              ) : quoteError ? (
                <p className="text-destructive">{quoteError}</p>
              ) : q ? (
                q.available ? (
                  <dl className="space-y-1.5">
                    <div className="flex justify-between"><dt className="text-muted-foreground">{formatMoney(q.pricePerNight, room.currency)} × {q.nights} {q.nights === 1 ? 'night' : 'nights'}</dt><dd className="tabular-nums">{formatMoney(q.totalPrice, room.currency)}</dd></div>
                    <div className="flex justify-between border-t pt-2 text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatMoney(q.totalPrice, room.currency)}</dd></div>
                    {q.unitsLeft <= 2 && <p className="pt-1 text-xs font-medium text-foreground">Only {q.unitsLeft} left for these dates</p>}
                  </dl>
                ) : (
                  <p className="font-medium">Not available for these dates. Try different dates.</p>
                )
              ) : null}
            </div>

            {methods.length > 1 && (
              <fieldset className="mt-5">
                <legend className="mb-2 text-sm font-medium">How would you like to pay?</legend>
                <RadioGroup value={method} onValueChange={(v) => setMethod(v as BookingPaymentMethod)} className="gap-2">
                  <Label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 font-normal has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                    <RadioGroupItem value="ONLINE" className="mt-0.5" />
                    <span><span className="block font-medium">Pay now</span><span className="text-xs text-muted-foreground">Secure online payment. Your room is held for {settings.payments.holdMinutes} minutes while you pay.</span></span>
                  </Label>
                  <Label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 font-normal has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                    <RadioGroupItem value="PAY_AT_HOTEL" className="mt-0.5" />
                    <span><span className="block font-medium">Pay at the hotel</span><span className="text-xs text-muted-foreground">Confirmed now, pay when you arrive.</span></span>
                  </Label>
                </RadioGroup>
              </fieldset>
            )}
            {methods.length === 1 && (
              <p className="mt-5 text-sm text-muted-foreground">
                {methods[0] === 'ONLINE' ? 'Payment is taken online when you book.' : 'You’ll pay at the hotel when you arrive.'}
              </p>
            )}

            <div className="mt-5 space-y-2">
              <Label htmlFor="requests">Special requests <span className="font-normal text-muted-foreground">(optional)</span></Label>
              <Textarea id="requests" rows={2} maxLength={500} value={requests} onChange={(e) => setRequests(e.target.value)} placeholder="Late arrival, cot, dietary needs…" />
            </div>

            <Button size="lg" className="mt-6 w-full" onClick={book} disabled={!canBook || createBooking.isPending}>
              {createBooking.isPending
                ? 'Booking…'
                : !isAuthenticated
                  ? 'Sign in to book'
                  : method === 'ONLINE'
                    ? 'Continue to payment'
                    : 'Confirm booking'}
            </Button>
            {methods.length === 0 && <p className="mt-3 text-sm text-destructive">Online booking is not available right now. Please contact the hotel.</p>}
            <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Booking directly with {settings.name}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default RoomDetail;
