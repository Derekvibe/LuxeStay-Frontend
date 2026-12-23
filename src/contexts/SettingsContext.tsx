'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useSettingsQuery } from '@/lib/queries';
import { formatMoney } from '@/lib/api';
import { applyBrand, applyFavicon } from '@/lib/brand';
import type { Branch, BrandSettings, HotelSettings } from '@/lib/types';

/**
 * The company's branding and its locations, as loaded by the server (and kept
 * fresh in the browser). This is what makes one codebase serve any hotel.
 *
 * Rooms, menu, times, currency, contact details and policies belong to a
 * location (branch). `settings` merges the brand with the location the guest
 * is looking at, so pages can simply read `settings.checkInTime` etc.
 *
 * The chosen location is kept in a cookie so the server renders pages for it.
 */

const LOCATION_COOKIE = 'hotel-location';

const FALLBACK: HotelSettings = {
  name: 'Hotel',
  tagline: '',
  description: '',
  logoUrl: null,
  heroImageUrl: null,
  primaryColor: '#1B2A4A',
  accentColor: '#E8B931',
  currency: 'NGN',
  timezone: 'Africa/Lagos',
  email: null,
  phone: null,
  address: null,
  checkInTime: '14:00',
  checkOutTime: '11:00',
  cancellationPolicy: '',
  amenities: [],
  socialLinks: {},
  payments: { payAtHotel: true, online: false, provider: 'none', testMode: false, holdMinutes: 30 },
  roomServiceEnabled: false,
  location: null,
};

export function mergeSettings(brand: BrandSettings, branch: Branch | null): HotelSettings {
  return {
    name: brand.name,
    tagline: brand.tagline,
    description: brand.description,
    logoUrl: brand.logoUrl,
    heroImageUrl: brand.heroImageUrl ?? branch?.heroImageUrl ?? null,
    primaryColor: brand.primaryColor,
    accentColor: brand.accentColor,
    amenities: brand.amenities,
    socialLinks: brand.socialLinks,
    payments: brand.payments,
    email: branch?.email ?? brand.email,
    currency: branch?.currency ?? FALLBACK.currency,
    timezone: branch?.timezone ?? FALLBACK.timezone,
    phone: branch?.phone ?? null,
    address: branch?.address ?? null,
    location: branch?.location ?? null,
    checkInTime: branch?.checkInTime ?? FALLBACK.checkInTime,
    checkOutTime: branch?.checkOutTime ?? FALLBACK.checkOutTime,
    cancellationPolicy: branch?.cancellationPolicy ?? '',
    roomServiceEnabled: branch?.roomServiceEnabled ?? false,
  };
}

function writeLocationCookie(slug: string) {
  document.cookie = `${LOCATION_COOKIE}=${encodeURIComponent(slug)}; path=/; max-age=31536000; samesite=lax`;
}

interface SettingsContextValue {
  settings: HotelSettings;
  /** Open locations (empty until loaded). */
  branches: Branch[];
  /** The location the guest is looking at. */
  branch: Branch | null;
  setBranch: (slug: string) => void;
  /** More than one location: show the picker. */
  multiLocation: boolean;
  isLoading: boolean;
  isError: boolean;
}

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

export const SettingsProvider: React.FC<{
  children: React.ReactNode;
  initialSettings: BrandSettings | null;
  initialLocation: string | null;
}> = ({ children, initialSettings, initialLocation }) => {
  const { data, isLoading, isError } = useSettingsQuery(initialSettings);
  const [slug, setSlug] = useState<string | null>(initialLocation);

  const branches = useMemo(() => data?.branches ?? [], [data]);
  const branch = branches.find((b) => b.slug === slug) ?? branches[0] ?? null;
  const settings = useMemo(() => (data ? mergeSettings(data, branch) : FALLBACK), [data, branch]);

  const setBranch = useCallback((next: string) => {
    setSlug(next);
    writeLocationCookie(next);
  }, []);

  // The server already themed the page; this keeps it in step if the brand changes.
  useEffect(() => {
    if (!data) return;
    applyBrand(data.primaryColor, data.accentColor);
    applyFavicon(data.logoUrl);
  }, [data]);

  return (
    <SettingsContext.Provider
      value={{ settings, branches, branch, setBranch, multiLocation: branches.length > 1, isLoading: isLoading && !data, isError }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within a SettingsProvider');
  return ctx;
}

/** Formats prices in the currency of the location the guest is looking at. */
export function useMoney() {
  const { settings } = useSettings();
  return useCallback((value: number, code?: string) => formatMoney(value, code ?? settings.currency), [settings.currency]);
}
