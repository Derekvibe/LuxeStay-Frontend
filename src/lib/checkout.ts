import type { Payment } from './types';

/**
 * Sends the guest to pay. A real provider returns a hosted checkout URL;
 * the built-in test provider has none, so we use our own /pay page.
 */
export function startCheckout(payment: Payment, navigate: (href: string) => void) {
  if (payment.checkoutUrl) {
    try {
      const url = new URL(payment.checkoutUrl);
      if (url.protocol === 'https:') {
        window.location.assign(url.toString());
        return;
      }
    } catch {
      /* fall through to our own page */
    }
  }
  navigate(`/pay/${payment.reference}`);
}
