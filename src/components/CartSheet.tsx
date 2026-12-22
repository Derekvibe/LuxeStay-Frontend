'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useCart } from '@/contexts/CartContext';
import { useSettings, useMoney } from '@/contexts/SettingsContext';
import { useAuth } from '@/contexts/AuthContext';
import { useCreateOrder, useCurrentStay } from '@/lib/queries';
import { ApiRequestError } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { startCheckout } from '@/lib/checkout';

export const CartSheet = () => {
  const money = useMoney();
  const { lines, subtotal, setQuantity, clear, open, setOpen } = useCart();
  const { settings } = useSettings();
  const { isAuthenticated } = useAuth();
  const { stay } = useCurrentStay(isAuthenticated);
  const createOrder = useCreateOrder();
  const router = useRouter();
  const navigate = (href: string) => router.push(href);
  const { toast } = useToast();
  const [notes, setNotes] = useState('');
  const [method, setMethod] = useState<'ROOM_CHARGE' | 'ONLINE'>('ROOM_CHARGE');

  const canOrder = !!stay && settings.roomServiceEnabled;

  const placeOrder = async () => {
    if (!stay) return;
    try {
      const { order, payment } = await createOrder.mutateAsync({
        bookingId: stay.id,
        items: lines.map((l) => ({ menuItemId: l.item.id, quantity: l.quantity })),
        notes: notes.trim() || undefined,
        paymentMethod: method,
      });
      clear();
      setNotes('');
      setOpen(false);
      if (payment) {
        startCheckout(payment, navigate);
      } else {
        toast({ title: 'Order placed', description: `${order.reference} is on its way to the kitchen.` });
        navigate('/dining#orders');
      }
    } catch (err) {
      toast({
        title: 'Could not place order',
        description: err instanceof ApiRequestError ? err.message : 'Please try again.',
        variant: 'destructive',
      });
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent className="flex w-full flex-col sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="font-display text-2xl">Room service</SheetTitle>
          <SheetDescription>
            {stay ? `Delivering to room ${stay.roomNumber ?? '—'}` : 'Available to guests once they have checked in.'}
          </SheetDescription>
        </SheetHeader>

        {lines.length === 0 ? (
          <div className="grid flex-1 place-items-center text-center text-sm text-muted-foreground">
            <div>
              <ShoppingBag className="mx-auto mb-3 h-8 w-8" aria-hidden />
              Your cart is empty.
            </div>
          </div>
        ) : (
          <div className="-mx-6 flex-1 overflow-y-auto px-6">
            <ul className="divide-y">
              {lines.map((l) => (
                <li key={l.item.id} className="flex items-center gap-3 py-3">
                  {l.item.imageUrl ? (
                    <img src={l.item.imageUrl} alt="" className="h-14 w-14 rounded-md object-cover" />
                  ) : (
                    <div className="h-14 w-14 rounded-md bg-muted" aria-hidden />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{l.item.name}</p>
                    <p className="text-xs text-muted-foreground tabular-nums">{money(l.item.price)}</p>
                  </div>
                  <div className="flex items-center gap-1" role="group" aria-label={`Quantity of ${l.item.name}`}>
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setQuantity(l.item.id, l.quantity - 1)} aria-label="Remove one">
                      {l.quantity === 1 ? <Trash2 className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}
                    </Button>
                    <span className="w-6 text-center text-sm tabular-nums" aria-live="polite">{l.quantity}</span>
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setQuantity(l.item.id, l.quantity + 1)} aria-label="Add one" disabled={l.quantity >= 20}>
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>

            {canOrder && (
              <div className="space-y-5 border-t py-5">
                <div className="space-y-2">
                  <Label htmlFor="order-notes">Notes for the kitchen</Label>
                  <Textarea id="order-notes" value={notes} maxLength={300} onChange={(e) => setNotes(e.target.value)} placeholder="Allergies, extra cutlery…" rows={2} />
                </div>
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium">Payment</legend>
                  <RadioGroup value={method} onValueChange={(v) => setMethod(v as typeof method)} className="gap-2">
                    <Label className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 font-normal has-[:checked]:border-primary">
                      <RadioGroupItem value="ROOM_CHARGE" /> Charge to my room
                    </Label>
                    {settings.payments.online && (
                      <Label className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 font-normal has-[:checked]:border-primary">
                        <RadioGroupItem value="ONLINE" /> Pay now online
                      </Label>
                    )}
                  </RadioGroup>
                </fieldset>
              </div>
            )}
          </div>
        )}

        {lines.length > 0 && (
          <SheetFooter className="flex-col gap-3 border-t pt-4 sm:flex-col sm:space-x-0">
            <div className="flex items-center justify-between text-base font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{money(subtotal)}</span>
            </div>
            {canOrder ? (
              <Button size="lg" onClick={placeOrder} disabled={createOrder.isPending}>
                {createOrder.isPending ? 'Placing order…' : method === 'ONLINE' ? 'Continue to payment' : 'Place order'}
              </Button>
            ) : (
              <p className="rounded-md bg-muted p-3 text-sm text-muted-foreground">
                {isAuthenticated
                  ? 'Room service opens once the front desk checks you in.'
                  : 'Sign in with the account you booked with to order to your room.'}
              </p>
            )}
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
};
