'use client';

import { AlertTriangle, CheckCircle2, CreditCard, FlaskConical, Loader2, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useSettings } from '@/contexts/SettingsContext';
import { usePayment, useSimulatePayment } from '@/lib/queries';
import { ApiRequestError, formatMoney } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

/**
 * Payment status page. Real providers redirect back here after their hosted
 * checkout; in test mode it also lets you simulate the provider's answer.
 */
const Pay = () => {
  const { reference } = useParams<{ reference: string }>();
  const { settings } = useSettings();
  const { data: payment, isLoading, error } = usePayment(reference);
  const simulate = useSimulatePayment(reference);
  const { toast } = useToast();

  const run = (outcome: 'success' | 'failure') =>
    simulate.mutate(outcome, {
      onError: (err) =>
        toast({ title: 'Payment error', description: err instanceof ApiRequestError ? err.message : 'Please try again.', variant: 'destructive' }),
    });

  const backTo =
    payment?.purpose === 'ORDER'
      ? { to: '/dining#orders', label: 'Back to my orders' }
      : payment?.purpose === 'RESERVATION'
        ? { to: '/bookings?tab=lounge', label: 'View my reservations' }
        : { to: '/bookings', label: 'View my bookings' };
  const what = payment?.purpose === 'ORDER' ? 'Food & drink order' : payment?.purpose === 'RESERVATION' ? 'Lounge reservation' : 'Room booking';
  const done =
    payment?.purpose === 'ORDER'
      ? 'Your order has gone to the kitchen.'
      : payment?.purpose === 'RESERVATION'
        ? 'Thank you. Your reservation is up to date. We look forward to seeing you.'
        : 'Your booking is confirmed. We look forward to welcoming you.';

  return (
    <div className="container mx-auto grid min-h-[70vh] place-items-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border bg-card p-8 shadow-luxury">
        {isLoading ? (
          <div className="grid place-items-center py-10" role="status" aria-label="Loading payment">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : error || !payment ? (
          <div className="text-center">
            <AlertTriangle className="mx-auto mb-4 h-10 w-10 text-muted-foreground" aria-hidden />
            <h1 className="text-2xl font-semibold">Payment not found</h1>
            <p className="mt-2 text-sm text-muted-foreground">Check the link, or find the booking in your account.</p>
            <Button asChild className="mt-6"><Link href="/bookings">My bookings</Link></Button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>{settings.name}</span>
              <span className="font-mono text-xs">{payment.reference}</span>
            </div>
            <p className="mt-6 text-sm text-muted-foreground">{what}</p>
            <p className="text-4xl font-semibold tabular-nums">{formatMoney(payment.amount, payment.currency)}</p>

            <div className="mt-8" aria-live="polite">
              {payment.status === 'SUCCEEDED' && (
                <div className="text-center">
                  <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-emerald-600" aria-hidden />
                  <h1 className="text-2xl font-semibold">Payment received</h1>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {done}
                  </p>
                  <Button asChild className="mt-6 w-full"><Link href={backTo.to}>{backTo.label}</Link></Button>
                </div>
              )}

              {(payment.status === 'FAILED' || payment.status === 'CANCELLED') && (
                <div className="text-center">
                  <XCircle className="mx-auto mb-3 h-12 w-12 text-destructive" aria-hidden />
                  <h1 className="text-2xl font-semibold">{payment.status === 'FAILED' ? 'Payment declined' : 'Payment cancelled'}</h1>
                  <p className="mt-2 text-sm text-muted-foreground">No money was taken. You can try again from {payment.purpose === 'ORDER' ? 'your orders' : payment.purpose === 'RESERVATION' ? 'your reservations' : 'your bookings'}.</p>
                  <Button asChild className="mt-6 w-full"><Link href={backTo.to}>{backTo.label}</Link></Button>
                </div>
              )}

              {payment.status === 'REFUNDED' && (
                <div className="text-center">
                  <h1 className="text-2xl font-semibold">Refunded</h1>
                  <Button asChild variant="outline" className="mt-6 w-full"><Link href={backTo.to}>{backTo.label}</Link></Button>
                </div>
              )}

              {payment.status === 'PENDING' &&
                (payment.provider === 'test' && settings.payments.testMode ? (
                  <div>
                    <div className="mb-5 flex gap-3 rounded-lg border border-dashed border-amber-400 bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
                      <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                      <p><span className="font-semibold">Test mode.</span> No real card is charged. Connect a payment provider before going live.</p>
                    </div>
                    <div className="grid gap-3">
                      <Button size="lg" className="gap-2" onClick={() => run('success')} disabled={simulate.isPending}>
                        <CreditCard className="h-4 w-4" /> {simulate.isPending ? 'Processing…' : 'Simulate successful payment'}
                      </Button>
                      <Button variant="outline" onClick={() => run('failure')} disabled={simulate.isPending}>Simulate declined card</Button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center">
                    <Loader2 className="mx-auto mb-3 h-8 w-8 animate-spin text-muted-foreground" aria-hidden />
                    <h1 className="text-xl font-semibold">Waiting for the payment provider…</h1>
                    <p className="mt-2 text-sm text-muted-foreground">This page updates automatically.</p>
                  </div>
                ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Pay;
