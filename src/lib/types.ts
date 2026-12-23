export type Role = 'GUEST' | 'STAFF' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: Role;
}

export interface Amenity {
  name: string;
  imageUrl: string | null;
}

/** A hotel location. Rooms, menu, times, currency and policies belong to a branch. */
export interface Branch {
  id: string;
  slug: string;
  name: string;
  /** ISO country code, e.g. "NG". */
  country: string | null;
  countryName: string | null;
  state: string | null;
  city: string | null;
  /** "Lekki, Lagos, Nigeria" (whatever parts are set). */
  location: string | null;
  description: string | null;
  heroImageUrl: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  timezone: string;
  currency: string;
  checkInTime: string;
  checkOutTime: string;
  cancellationPolicy: string | null;
  roomServiceEnabled: boolean;
  /** The location has lounge spaces guests can reserve. */
  hasLounge?: boolean;
}

export interface BranchSummary {
  id: string;
  slug: string;
  name: string;
  city: string | null;
  currency: string;
}

/** What /api/settings returns: the company brand plus its open locations. */
export interface BrandSettings {
  name: string;
  tagline: string;
  description: string;
  logoUrl: string | null;
  heroImageUrl: string | null;
  primaryColor: string;
  accentColor: string;
  email: string | null;
  amenities: Amenity[];
  socialLinks: Record<string, string>;
  payments: HotelSettings['payments'];
  branches: Branch[];
}

/** Brand merged with the location the guest is looking at (see SettingsContext). */
export interface HotelSettings {
  name: string;
  tagline: string;
  description: string;
  logoUrl: string | null;
  heroImageUrl: string | null;
  primaryColor: string;
  accentColor: string;
  currency: string;
  timezone: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  /** The chosen location's city, state and country in one line. */
  location: string | null;
  checkInTime: string;
  checkOutTime: string;
  cancellationPolicy: string;
  amenities: Amenity[];
  socialLinks: Record<string, string>;
  payments: {
    payAtHotel: boolean;
    online: boolean;
    provider: string;
    testMode: boolean;
    holdMinutes: number;
  };
  roomServiceEnabled: boolean;
}

export interface Availability {
  available: boolean;
  unitsLeft: number;
  nights: number;
  totalPrice: number;
}

export interface Room {
  id: string;
  slug: string;
  name: string;
  description: string;
  pricePerNight: number;
  capacity: number;
  bedType: string | null;
  sizeSqm: number | null;
  totalUnits: number;
  imageUrl: string;
  gallery: string[];
  features: string[];
  availability?: Availability;
  branchId?: string;
  branch?: BranchSummary;
  currency?: string;
}

export interface Quote {
  available: boolean;
  unitsLeft: number;
  capacity: number;
  nights: number;
  pricePerNight: number;
  totalPrice: number;
}

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED';
export type PaymentState = 'UNPAID' | 'PARTIAL' | 'PAID' | 'REFUND_DUE' | 'REFUNDED' | 'NONE';
export type BookingPaymentMethod = 'ONLINE' | 'PAY_AT_HOTEL';
export type PaymentStatus = 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'CANCELLED' | 'REFUNDED';

export interface Payment {
  id: string;
  reference: string;
  purpose: 'BOOKING' | 'ORDER' | 'RESERVATION';
  bookingId: string | null;
  orderId: string | null;
  reservationId?: string | null;
  amount: number;
  currency: string;
  provider: string;
  method: string;
  status: PaymentStatus;
  checkoutUrl: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface Folio {
  room: number;
  roomService: number;
  charges: number;
  paid: number;
  refunded: number;
  balance: number;
}

export interface Booking {
  id: string;
  reference: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  pricePerNight: number;
  totalPrice: number;
  status: BookingStatus;
  paymentMethod: BookingPaymentMethod;
  holdExpiresAt: string | null;
  specialRequests: string | null;
  cancelReason: string | null;
  createdAt: string;
  roomNumber: string | null;
  folio?: Folio;
  paymentState?: PaymentState;
  payments?: Payment[];
  room?: { id: string; name: string; slug: string; imageUrl: string };
  branchId?: string;
  currency?: string;
  branch?: BranchSummary;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string | null;
  tags: string[];
  prepMinutes: number;
  isAvailable: boolean;
}

export interface MenuCategory {
  id: string;
  name: string;
  description: string | null;
  items: MenuItem[];
}

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'RECEIVED'
  | 'PREPARING'
  | 'READY'
  | 'ON_THE_WAY'
  | 'DELIVERED'
  | 'CANCELLED';

export interface Order {
  id: string;
  reference: string;
  bookingId: string | null;
  reservationId?: string | null;
  /** Where the food goes: a hotel room, or a lounge table. */
  destination?: 'ROOM' | 'TABLE';
  table?: { reservationReference: string; label: string | null; spaceName: string } | null;
  status: OrderStatus;
  paymentMethod: 'ONLINE' | 'ROOM_CHARGE' | 'TABLE_BILL';
  paymentState?: PaymentState;
  subtotal: number;
  total: number;
  notes: string | null;
  cancelReason: string | null;
  createdAt: string;
  updatedAt: string;
  roomNumber: string | null;
  items: { id: string; name: string; unitPrice: number; quantity: number; lineTotal: number }[];
  payments?: Payment[];
  currency?: string;
  branchId?: string;
}

/* ---------- lounge ---------- */

/** TABLES: seats shared by many parties. PRIVATE: the whole space for one party, approved by the hotel. */
export type LoungeKind = 'TABLES' | 'PRIVATE';
/** FREE; DEPOSIT per person (paid online, taken off the bill); HIRE_FEE for the space (added to the bill). */
export type LoungePricing = 'FREE' | 'DEPOSIT' | 'HIRE_FEE';

export interface LoungeSpace {
  id: string;
  branchId: string;
  slug: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  kind: LoungeKind;
  capacity: number;
  minPartySize: number;
  maxPartySize: number;
  openingTime: string;
  closingTime: string;
  slotMinutes: number;
  durationMinutes: number;
  pricing: LoungePricing;
  price: number;
  terms: string | null;
  branch?: BranchSummary;
  currency?: string;
}

export interface LoungeSlot {
  time: string;
  startMinute: number;
  startsAt: string;
  available: boolean;
  /** TABLES only. */
  seatsLeft?: number;
}

export type ReservationStatus =
  | 'REQUESTED'
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'SEATED'
  | 'COMPLETED'
  | 'NO_SHOW'
  | 'CANCELLED'
  | 'DECLINED';

export interface ReservationBill {
  hireFee: number;
  dining: number;
  charges: number;
  paid: number;
  refunded: number;
  balance: number;
  credit: number;
  /** Deposit or hire fee still to pay before the reservation is confirmed. */
  upfrontDue: number;
}

export interface Reservation {
  id: string;
  reference: string;
  branchId: string;
  spaceId: string;
  guestName: string;
  guestPhone: string | null;
  date: string;
  time: string;
  endTime: string;
  startsAt: string;
  endsAt: string;
  partySize: number;
  kind: LoungeKind;
  pricing: LoungePricing;
  depositAmount: number;
  hireFee: number;
  currency: string;
  status: ReservationStatus;
  occasion: string | null;
  notes: string | null;
  tableLabel: string | null;
  holdExpiresAt: string | null;
  cancelReason: string | null;
  createdAt: string;
  space?: { id: string; slug: string; name: string; kind: LoungeKind; terms: string | null };
  branch?: BranchSummary & { phone: string | null; address: string | null };
  bill?: ReservationBill;
  paymentState?: PaymentState;
  payments?: Payment[];
  orders?: Order[];
}
