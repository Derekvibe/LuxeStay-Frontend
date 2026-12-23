import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, json } from './api';
import type {
  Booking,
  BookingPaymentMethod,
  BrandSettings,
  LoungeSlot,
  LoungeSpace,
  MenuCategory,
  Order,
  Payment,
  Quote,
  Reservation,
  Room,
} from './types';

export interface StaySearch {
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  /** Location slug. */
  branch?: string;
}

export const toQuery = (s: StaySearch) => {
  const p = new URLSearchParams();
  if (s.checkIn && s.checkOut) {
    p.set('checkIn', s.checkIn);
    p.set('checkOut', s.checkOut);
  }
  if (s.guests) p.set('guests', String(s.guests));
  if (s.branch) p.set('branch', s.branch);
  const q = p.toString();
  return q ? `?${q}` : '';
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Read dates and guests from a URL (the same way on the server and in the browser). */
export function staySearchFrom(params: { get(name: string): string | null }): StaySearch {
  const checkIn = params.get('checkIn') ?? undefined;
  const checkOut = params.get('checkOut') ?? undefined;
  const guestsRaw = Number(params.get('guests'));
  const guests = guestsRaw > 0 && guestsRaw <= 20 ? Math.floor(guestsRaw) : undefined;
  if (checkIn && checkOut && DATE.test(checkIn) && DATE.test(checkOut)) return { checkIn, checkOut, guests };
  return guests ? { guests } : {};
}

/* ---------- hotel ---------- */

export function useSettingsQuery(initialData?: BrandSettings | null) {
  return useQuery({
    queryKey: ['settings'],
    staleTime: 5 * 60_000,
    initialData: initialData ?? undefined,
    queryFn: () => api<{ settings: BrandSettings }>('/api/settings').then((r) => r.settings),
  });
}

/** A location's menu (slug). */
export function useMenu(branch: string | undefined) {
  return useQuery({
    queryKey: ['menu', branch],
    enabled: !!branch,
    queryFn: () =>
      api<{ categories: MenuCategory[] }>(`/api/menu?branch=${encodeURIComponent(branch!)}`).then((r) => r.categories),
  });
}

/* ---------- rooms ---------- */

export function useRooms(search: StaySearch = {}) {
  return useQuery({
    queryKey: ['rooms', search],
    queryFn: () => api<{ rooms: Room[] }>(`/api/rooms${toQuery(search)}`).then((r) => r.rooms),
  });
}

export function useRoom(slug: string | undefined) {
  return useQuery({
    queryKey: ['room', slug],
    enabled: !!slug,
    retry: false,
    queryFn: () => api<{ room: Room }>(`/api/rooms/${encodeURIComponent(slug!)}`).then((r) => r.room),
  });
}

export function useQuote(roomId: string | undefined, checkIn?: string, checkOut?: string, guests?: number) {
  return useQuery({
    queryKey: ['quote', roomId, checkIn, checkOut, guests],
    enabled: !!roomId && !!checkIn && !!checkOut && checkOut > checkIn,
    retry: false,
    queryFn: () =>
      api<Quote>(`/api/rooms/${roomId}/availability${toQuery({ checkIn, checkOut, guests })}`),
  });
}

/* ---------- bookings ---------- */

export function useMyBookings(enabled = true) {
  return useQuery({
    queryKey: ['my-bookings'],
    enabled,
    queryFn: () => api<{ bookings: Booking[] }>('/api/bookings/me').then((r) => r.bookings),
  });
}

/** The booking the guest is currently staying in, if any (enables room service). */
export function useCurrentStay(enabled = true) {
  const q = useMyBookings(enabled);
  return { ...q, stay: q.data?.find((b) => b.status === 'CHECKED_IN') ?? null };
}

export function useCreateBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      roomId: string;
      checkIn: string;
      checkOut: string;
      guests: number;
      paymentMethod: BookingPaymentMethod;
      specialRequests?: string;
    }) =>
      api<{ booking: Booking; payment: Payment | null }>('/api/bookings', {
        method: 'POST',
        ...json(input),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-bookings'] });
      qc.invalidateQueries({ queryKey: ['rooms'] });
      qc.invalidateQueries({ queryKey: ['quote'] });
    },
  });
}

export function usePayBooking() {
  return useMutation({
    mutationFn: (bookingId: string) =>
      api<{ payment: Payment }>(`/api/bookings/${bookingId}/pay`, { method: 'POST', ...json({}) }).then(
        (r) => r.payment,
      ),
  });
}

export function useCancelBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api<{ booking: Booking }>(`/api/bookings/${id}/cancel`, { method: 'POST', ...json({}) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-bookings'] });
      qc.invalidateQueries({ queryKey: ['rooms'] });
    },
  });
}

/* ---------- payments ---------- */

export function usePayment(reference: string | undefined) {
  return useQuery({
    queryKey: ['payment', reference],
    enabled: !!reference,
    retry: false,
    // Keep polling while the provider hasn't answered yet.
    refetchInterval: (q) => (q.state.data?.status === 'PENDING' ? 4000 : false),
    queryFn: () => api<{ payment: Payment }>(`/api/payments/${reference}`).then((r) => r.payment),
  });
}

export function useSimulatePayment(reference: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (outcome: 'success' | 'failure') =>
      api<{ payment: Payment }>(`/api/payments/${reference}/simulate`, {
        method: 'POST',
        ...json({ outcome }),
      }).then((r) => r.payment),
    onSuccess: (payment) => {
      qc.setQueryData(['payment', reference], payment);
      qc.invalidateQueries({ queryKey: ['my-bookings'] });
      qc.invalidateQueries({ queryKey: ['my-orders'] });
      qc.invalidateQueries({ queryKey: ['my-reservations'] });
    },
  });
}

/* ---------- lounge ---------- */

/** A location's lounge spaces (slug). */
export function useLoungeSpaces(branch: string | undefined) {
  return useQuery({
    queryKey: ['lounge-spaces', branch],
    enabled: !!branch,
    queryFn: () =>
      api<{ spaces: LoungeSpace[] }>(`/api/lounge/spaces?branch=${encodeURIComponent(branch!)}`).then((r) => r.spaces),
  });
}

/** Which start times are free for this party on this day. */
export function useLoungeAvailability(spaceId: string | undefined, date: string, partySize: number) {
  return useQuery({
    queryKey: ['lounge-availability', spaceId, date, partySize],
    enabled: !!spaceId && !!date && partySize > 0,
    retry: false,
    queryFn: () =>
      api<{ slots: LoungeSlot[] }>(
        `/api/lounge/spaces/${encodeURIComponent(spaceId!)}/availability?date=${date}&partySize=${partySize}`,
      ).then((r) => r.slots),
  });
}

export function useMyReservations(enabled = true) {
  return useQuery({
    queryKey: ['my-reservations'],
    enabled,
    // While seated, the bill and orders change as the kitchen works.
    refetchInterval: (q) => (q.state.data?.some((r) => r.status === 'SEATED') ? 20_000 : false),
    queryFn: () => api<{ reservations: Reservation[] }>('/api/reservations/me').then((r) => r.reservations),
  });
}

/** The lounge table the guest is sitting at right now, if any (enables ordering to the table). */
export function useCurrentTable(enabled = true) {
  const q = useMyReservations(enabled);
  return { ...q, table: q.data?.find((r) => r.status === 'SEATED') ?? null };
}

export function useCreateReservation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      spaceId: string;
      date: string;
      time: string;
      partySize: number;
      phone?: string;
      occasion?: string;
      notes?: string;
    }) =>
      api<{ reservation: Reservation; payment: Payment | null }>('/api/reservations', {
        method: 'POST',
        ...json(input),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-reservations'] });
      qc.invalidateQueries({ queryKey: ['lounge-availability'] });
    },
  });
}

/** Pay the deposit or hire fee, or what is left on the table bill. */
export function usePayReservation() {
  return useMutation({
    mutationFn: (id: string) =>
      api<{ payment: Payment }>(`/api/reservations/${id}/pay`, { method: 'POST', ...json({}) }).then((r) => r.payment),
  });
}

export function useCancelReservation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api<{ reservation: Reservation }>(`/api/reservations/${id}/cancel`, { method: 'POST', ...json({}) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-reservations'] });
      qc.invalidateQueries({ queryKey: ['lounge-availability'] });
    },
  });
}

/* ---------- room service ---------- */

export function useMyOrders(enabled = true) {
  return useQuery({
    queryKey: ['my-orders'],
    enabled,
    // Live-ish status tracking for orders still on their way.
    refetchInterval: (q) =>
      q.state.data?.some((o) => !['DELIVERED', 'CANCELLED'].includes(o.status)) ? 15_000 : false,
    queryFn: () => api<{ orders: Order[] }>('/api/orders/me').then((r) => r.orders),
  });
}

export function useCreateOrder() {
  const qc = useQueryClient();
  return useMutation({
    /** Either bookingId (to the room) or reservationId (to the lounge table). */
    mutationFn: (input: {
      bookingId?: string;
      reservationId?: string;
      items: { menuItemId: string; quantity: number }[];
      notes?: string;
      paymentMethod: 'ONLINE' | 'ROOM_CHARGE' | 'TABLE_BILL';
    }) => api<{ order: Order; payment: Payment | null }>('/api/orders', { method: 'POST', ...json(input) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-orders'] });
      qc.invalidateQueries({ queryKey: ['my-bookings'] });
      qc.invalidateQueries({ queryKey: ['my-reservations'] });
    },
  });
}

export function useCancelOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<{ order: Order }>(`/api/orders/${id}/cancel`, { method: 'POST', ...json({}) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-orders'] });
      qc.invalidateQueries({ queryKey: ['my-bookings'] });
      qc.invalidateQueries({ queryKey: ['my-reservations'] });
    },
  });
}

export function usePayOrder() {
  return useMutation({
    mutationFn: (orderId: string) =>
      api<{ payment: Payment }>(`/api/orders/${orderId}/pay`, { method: 'POST', ...json({}) }).then(
        (r) => r.payment,
      ),
  });
}

/* ---------- date helpers ---------- */

/** Local calendar date as YYYY-MM-DD. */
export function isoDay(offsetDays = 0, from = new Date()) {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + offsetDays);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function addDaysIso(iso: string, days: number) {
  const [y, m, d] = iso.split('-').map(Number);
  return isoDay(days, new Date(y, m - 1, d));
}

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = {}) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...opts,
  });
}

export function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}
