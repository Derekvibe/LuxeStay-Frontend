'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CalendarDays, Hash, Receipt, Sofa, Users, UtensilsCrossed } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
import { PaymentStateBadge, ReservationStatusBadge } from '@/components/StatusBadge';
import { useSettings } from '@/contexts/SettingsContext';
import { formatDate, useCancelReservation, usePayReservation } from '@/lib/queries';
import { ApiRequestError, formatMoney } from '@/lib/api';
import { startCheckout } from '@/lib/checkout';
import { useToast } from '@/hooks/use-toast';
import type { Reservation } from '@/lib/types';
import { cn } from '@/lib/utils';

const payBy = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

const hasStarted = (iso: string) => new Date(iso).getTime() <= Date.now();

export const ReservationCard = ({ reservation: r, highlight }: { reservation: Reservation; highlight: boolean }) => {
  const { settings, multiLocation } = useSettings();
  const router = useRouter();
  const navigate = (href: string) => router.push(href);
  const { toast } = useToast();
  const pay = usePayReservation();
  const cancel = useCancelReservation();
  const bill = r.bill;
  const money = (n: number) => formatMoney(n, r.currency);

  const closed = ['CANCELLED', 'DECLINED', 'NO_SHOW'].includes(r.status);
  const due =
    r.status === 'PENDING_PAYMENT' ? bill?.upfrontDue ?? 0 : ['CONFIRMED', 'SEATED'].includes(r.status) ? bill?.balance ?? 0 : 0;
  const canPay = settings.payments.online && due > 0;
  const canCancel = ['REQUESTED', 'PENDING_PAYMENT', 'CONFIRMED'].includes(r.status) && !hasStarted(r.startsAt);
  const seated = r.status === 'SEATED';
  const orders = (r.orders ?? []).filter((o) => o.status !== 'CANCELLED');

  const err = (title: string) => (e: unknown) =>
    toast({ title, description: e instanceof ApiRequestError ? e.message : 'Please try again.', variant: 'destructive' });

  const onPay = () => pay.mutate(r.id, { onSuccess: (p) => startCheckout(p, navigate), onError: err('Could not start payment') });
  const onCancel = () =>
    cancel.mutate(r.id, {
      onSuccess: () => toast({ title: 'Reservation cancelled', description: r.reference }),
      onError: err('Could not cancel'),
    });

  return (
    <article
      id={`booking-${r.reference}`}
      className={cn('flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-card md:p-6', highlight && 'ring-2 ring-primary')}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">{r.space?.name ?? 'Lounge'}</h2>
          <p className="mt-0.5 flex items-center gap-1 font-mono text-xs text-muted-foreground">
            <Hash className="h-3 w-3" aria-hidden />{r.reference}
            {r.branch && multiLocation ? <span className="font-sans"> · {r.branch.name}</span> : null}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ReservationStatusBadge status={r.status} />
          {r.paymentState && !closed && r.paymentState !== 'NONE' && <PaymentStateBadge state={r.paymentState} />}
          {r.paymentState === 'REFUND_DUE' && closed && <PaymentStateBadge state="REFUND_DUE" />}
        </div>
      </div>

      <dl className="grid gap-3 text-sm sm:grid-cols-3">
        <div className="flex gap-2"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden /><div><dt className="sr-only">When</dt><dd>{formatDate(r.date)}</dd><dd className="text-xs text-muted-foreground">{r.time} – {r.endTime}</dd></div></div>
        <div className="flex gap-2"><Users className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden /><div><dt className="sr-only">Party</dt><dd>{r.partySize} {r.partySize === 1 ? 'guest' : 'guests'}</dd>{r.occasion && <dd className="text-xs text-muted-foreground">{r.occasion}</dd>}</div></div>
        <div className="flex gap-2"><Sofa className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden /><div><dt className="sr-only">Table</dt><dd>{r.kind === 'PRIVATE' ? 'Private hire' : r.tableLabel ? `Table ${r.tableLabel}` : 'Table given on arrival'}</dd></div></div>
      </dl>

      {r.status === 'REQUESTED' && (
        <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">The hotel will look at your request and confirm it here. Nothing is charged until they do.</p>
      )}
      {r.status === 'PENDING_PAYMENT' && (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
          Pay {money(due)}{r.holdExpiresAt ? ` by ${payBy(r.holdExpiresAt)}` : ''} to keep this reservation.
        </p>
      )}
      {(r.status === 'CANCELLED' || r.status === 'DECLINED') && r.cancelReason && (
        <p className="text-sm text-muted-foreground">{r.cancelReason}</p>
      )}
      {r.paymentState === 'REFUND_DUE' && closed && (
        <p className="text-sm text-muted-foreground">The hotel will refund what you paid under its cancellation policy.</p>
      )}

      {bill && !closed && bill.charges + bill.paid > 0 && (
        <Collapsible>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <div>
              <p className="text-xs text-muted-foreground">{bill.balance > 0 ? 'Balance due' : bill.credit > 0 ? 'In credit' : 'Total'}</p>
              <p className="text-xl font-semibold tabular-nums">{money(bill.balance > 0 ? bill.balance : bill.credit > 0 ? bill.credit : bill.charges)}</p>
            </div>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="sm" className="gap-2"><Receipt className="h-4 w-4" />View bill</Button>
            </CollapsibleTrigger>
          </div>
          <CollapsibleContent>
            <dl className="mt-3 space-y-1.5 rounded-lg bg-muted/60 p-4 text-sm">
              {bill.hireFee > 0 && <div className="flex justify-between"><dt>Hire fee</dt><dd className="tabular-nums">{money(bill.hireFee)}</dd></div>}
              {orders.map((o) => (
                <div key={o.id} className="flex justify-between gap-4">
                  <dt className="min-w-0 truncate">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}{o.paymentMethod === 'ONLINE' ? ' (paid online)' : ''}</dt>
                  <dd className="tabular-nums">{money(o.total)}</dd>
                </div>
              ))}
              <div className="flex justify-between border-t pt-1.5 font-medium"><dt>Total charges</dt><dd className="tabular-nums">{money(bill.charges)}</dd></div>
              {bill.paid > 0 && <div className="flex justify-between text-muted-foreground"><dt>Paid{r.depositAmount > 0 ? ' (incl. deposit)' : ''}</dt><dd className="tabular-nums">−{money(bill.paid)}</dd></div>}
              {bill.refunded > 0 && <div className="flex justify-between text-muted-foreground"><dt>Refunded</dt><dd className="tabular-nums">{money(bill.refunded)}</dd></div>}
              <div className="flex justify-between border-t pt-1.5 font-semibold">
                <dt>{bill.credit > 0 ? 'In credit' : 'Balance'}</dt>
                <dd className="tabular-nums">{money(bill.credit > 0 ? bill.credit : bill.balance)}</dd>
              </div>
            </dl>
          </CollapsibleContent>
        </Collapsible>
      )}

      {(canPay || canCancel || seated) && (
        <div className="flex flex-wrap gap-2">
          {canPay && (
            <Button onClick={onPay} disabled={pay.isPending}>
              {pay.isPending ? 'Starting…' : r.status === 'PENDING_PAYMENT' ? `Pay ${money(due)} to confirm` : `Pay bill · ${money(due)}`}
            </Button>
          )}
          {seated && (
            <Button asChild variant="secondary" className="gap-2"><Link href="/dining"><UtensilsCrossed className="h-4 w-4" />Order to my table</Link></Button>
          )}
          {canCancel && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" className="text-destructive hover:text-destructive" disabled={cancel.isPending}>
                  {r.status === 'REQUESTED' ? 'Withdraw request' : 'Cancel reservation'}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Cancel this reservation?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {r.space?.name}, {formatDate(r.date)} at {r.time}. This can’t be undone.
                    {bill && bill.paid > 0 ? ' Any refund is handled by the hotel under its cancellation policy.' : ''}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep it</AlertDialogCancel>
                  <AlertDialogAction onClick={onCancel} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Cancel reservation</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      )}
    </article>
  );
};
