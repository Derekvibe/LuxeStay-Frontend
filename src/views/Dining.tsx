'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Clock, DoorOpen, Plus, ShoppingBag, UtensilsCrossed, Wine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { PageHeader } from '@/components/PageHeader';
import { OrderStatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { useSettings, useMoney } from '@/contexts/SettingsContext';
import { formatTime, useCancelOrder, useMenu, useMyOrders, usePayOrder } from '@/lib/queries';
import { useOrderTargets } from '@/lib/orderTarget';
import { ApiRequestError, formatMoney } from '@/lib/api';
import { startCheckout } from '@/lib/checkout';
import { useToast } from '@/hooks/use-toast';
import type { Order, OrderStatus } from '@/lib/types';
import { cn } from '@/lib/utils';
import { responsive } from '@/lib/images';

const STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'RECEIVED', label: 'Received' },
  { status: 'PREPARING', label: 'Preparing' },
  { status: 'READY', label: 'Ready' },
  { status: 'ON_THE_WAY', label: 'On the way' },
  { status: 'DELIVERED', label: 'Delivered' },
];

const OrderCard = ({ order }: { order: Order }) => {
  const { toast } = useToast();
  const router = useRouter();
  const navigate = (href: string) => router.push(href);
  const cancel = useCancelOrder();
  const pay = usePayOrder();
  const step = STEPS.findIndex((s) => s.status === order.status);
  const live = step >= 0;
  const err = (title: string) => (e: unknown) =>
    toast({ title, description: e instanceof ApiRequestError ? e.message : 'Please try again.', variant: 'destructive' });

  return (
    <article className="rounded-xl border bg-card p-5 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-muted-foreground">{order.reference} · {formatTime(order.createdAt)}</p>
          <p className="mt-1 font-medium">
            {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
          </p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      {live && (
        <ol className="mt-5 grid grid-cols-5 gap-2" aria-label="Order progress">
          {STEPS.map((s, i) => (
            <li key={s.status} className="flex flex-col gap-2" aria-current={i === step ? 'step' : undefined}>
              <span className={cn('h-1.5 rounded-full', i <= step ? 'bg-primary' : 'bg-muted')} />
              <span className={cn('text-xs', i <= step ? 'font-medium text-foreground' : 'text-muted-foreground')}>{s.label}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <p className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground tabular-nums">{formatMoney(order.total, order.currency)}</span>{' '}
          · {order.paymentMethod === 'ROOM_CHARGE' ? 'Charged to room' : order.paymentMethod === 'TABLE_BILL' ? 'On your table bill' : order.paymentState === 'PAID' ? 'Paid online' : 'Pay online'}
          {order.destination === 'TABLE' && order.table
            ? ` · ${order.table.label ? `Table ${order.table.label}, ` : ''}${order.table.spaceName}`
            : order.roomNumber ? ` · Room ${order.roomNumber}` : ''}
        </p>
        <div className="flex gap-2">
          {order.status === 'PENDING_PAYMENT' && (
            <Button size="sm" disabled={pay.isPending} onClick={() => pay.mutate(order.id, { onSuccess: (p) => startCheckout(p, navigate), onError: err('Could not start payment') })}>
              Pay now
            </Button>
          )}
          {(order.status === 'PENDING_PAYMENT' || order.status === 'RECEIVED') && (
            <Button size="sm" variant="ghost" disabled={cancel.isPending} onClick={() => cancel.mutate(order.id, { onError: err('Could not cancel') })}>
              Cancel
            </Button>
          )}
        </div>
      </div>
    </article>
  );
};

const Dining = () => {
  const money = useMoney();
  const { settings, branch } = useSettings();
  const { isAuthenticated } = useAuth();
  const menu = useMenu(branch?.slug);
  const targets = useOrderTargets();
  const target = targets[0] ?? null;
  const orders = useMyOrders(isAuthenticated);
  const { add, lines, count, subtotal, setOpen } = useCart();
  const { toast } = useToast();

  const canOrder = !!target;
  const inCart = (id: string) => lines.find((l) => l.item.id === id)?.quantity ?? 0;
  const live = new Set(targets.map((t) => (t.kind === 'TABLE' ? t.reservation.id : t.booking.id)));
  const activeOrders = (orders.data ?? []).filter(
    (o) => live.has(o.bookingId ?? '') || live.has(o.reservationId ?? '') || !['DELIVERED', 'CANCELLED'].includes(o.status),
  );

  // Arriving from the cart or a booking with #orders: scroll to the order tracker.
  useEffect(() => {
    if (window.location.hash === '#orders' && orders.data) document.getElementById('orders')?.scrollIntoView({ behavior: 'smooth' });
  }, [orders.data]);

  return (
    <>
      <PageHeader
        eyebrow={settings.roomServiceEnabled ? 'Dining & room service' : 'Dining'}
        title="Our menu"
        description={settings.roomServiceEnabled ? 'Browse the menu. Guests who are checked in can order straight to their room, and lounge guests to their table.' : 'What’s cooking in our kitchen.'}
      >
        {target ? (
          <div className="inline-flex flex-wrap items-center gap-3 rounded-lg border bg-card px-4 py-3 text-sm">
            {target.kind === 'TABLE' ? <Wine className="h-4 w-4 text-primary" aria-hidden /> : <DoorOpen className="h-4 w-4 text-primary" aria-hidden />}
            <span>Ordering to <span className="font-semibold">{target.label}</span>{targets.length > 1 ? ' (you can change this in your order)' : ''}</span>
          </div>
        ) : (
          settings.roomServiceEnabled && (
            <p className="inline-flex items-center gap-2 rounded-lg border bg-card px-4 py-3 text-sm text-muted-foreground">
              <UtensilsCrossed className="h-4 w-4" aria-hidden />
              {isAuthenticated ? 'Room service opens once you’ve checked in.' : 'Staying with us? Sign in after check-in to order to your room.'}
            </p>
          )
        )}
      </PageHeader>

      <div className="container mx-auto px-4 py-10">
        {menu.isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-72 rounded-xl" />)}</div>
        ) : !menu.data?.length ? (
          <div className="rounded-xl border border-dashed p-12 text-center text-muted-foreground">The menu will be published soon.</div>
        ) : (
          <div className="grid gap-10 lg:grid-cols-[200px_1fr]">
            <nav className="lg:sticky lg:top-24 lg:self-start" aria-label="Menu sections">
              <ul className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-1">
                {menu.data.map((c) => (
                  <li key={c.id}>
                    <a href={`#cat-${c.id}`} className="block whitespace-nowrap rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">{c.name}</a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="space-y-14">
              {menu.data.map((c) => (
                <section key={c.id} id={`cat-${c.id}`} className="scroll-mt-24">
                  <h2 className="text-2xl font-semibold md:text-3xl">{c.name}</h2>
                  {c.description && <p className="mt-1 text-muted-foreground">{c.description}</p>}
                  <ul className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {c.items.map((item) => {
                      const qty = inCart(item.id);
                      return (
                        <li key={item.id} className={cn('flex flex-col overflow-hidden rounded-xl border bg-card', !item.isAvailable && 'opacity-60')}>
                          {item.imageUrl && (
                            <img {...responsive(item.imageUrl, 'grid3')} alt="" loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover" />
                          )}
                          <div className="flex flex-1 flex-col gap-2 p-4">
                            <div className="flex items-start justify-between gap-3">
                              <h3 className="font-sans text-base font-semibold">{item.name}</h3>
                              <p className="font-medium tabular-nums">{money(item.price)}</p>
                            </div>
                            {item.description && <p className="line-clamp-2 text-sm text-muted-foreground">{item.description}</p>}
                            <div className="mt-auto flex flex-wrap items-center gap-2 pt-2 text-xs text-muted-foreground">
                              <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" aria-hidden />~{item.prepMinutes} min</span>
                              {item.tags.map((t) => <span key={t} className="rounded-full bg-muted px-2 py-0.5">{t}</span>)}
                            </div>
                            {!item.isAvailable ? (
                              <p className="pt-2 text-sm font-medium text-muted-foreground">Sold out today</p>
                            ) : canOrder ? (
                              <Button
                                variant={qty ? 'secondary' : 'outline'}
                                size="sm"
                                className="mt-2 gap-1.5"
                                onClick={() => {
                                  add({ id: item.id, name: item.name, price: item.price, imageUrl: item.imageUrl });
                                  toast({ title: `Added ${item.name}` });
                                }}
                              >
                                {qty ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                                {qty ? `In cart (${qty}) · add another` : 'Add to order'}
                              </Button>
                            ) : null}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          </div>
        )}

        {isAuthenticated && activeOrders.length > 0 && (
          <section id="orders" className="mt-16 scroll-mt-24">
            <h2 className="mb-5 text-2xl font-semibold md:text-3xl">Your orders</h2>
            <div className="grid gap-4 lg:grid-cols-2">{activeOrders.map((o) => <OrderCard key={o.id} order={o} />)}</div>
          </section>
        )}
      </div>

      {canOrder && count > 0 && (
        <div className="sticky bottom-4 z-40 mx-auto w-full max-w-md px-4 pb-2">
          <Button size="lg" className="w-full justify-between shadow-luxury" onClick={() => setOpen(true)}>
            <span className="flex items-center gap-2"><ShoppingBag className="h-4 w-4" />View order ({count})</span>
            <span className="tabular-nums">{money(subtotal)}</span>
          </Button>
        </div>
      )}
    </>
  );
};

export default Dining;
