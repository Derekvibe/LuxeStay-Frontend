'use client';

import { Mail, MapPin, Phone } from 'lucide-react';
import Link from 'next/link';
import { useSettings } from '@/contexts/SettingsContext';
import { BrandMark } from './BrandMark';

const SOCIAL_LABELS: Record<string, string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  x: 'X',
  twitter: 'X',
  tiktok: 'TikTok',
  linkedin: 'LinkedIn',
  youtube: 'YouTube',
  whatsapp: 'WhatsApp',
  website: 'Website',
};

/** Only http(s) links from settings are rendered, so a bad value can't become a javascript: URL. */
const safeUrl = (url: string) => {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
};

export const Footer = () => {
  const { settings } = useSettings();
  const year = new Date().getFullYear();
  const socials = Object.entries(settings.socialLinks)
    .map(([k, v]) => [k, safeUrl(v)] as const)
    .filter((e): e is readonly [string, string] => !!e[1]);

  return (
    <footer className="border-t bg-muted/40">
      <div className="container mx-auto grid gap-10 px-4 py-14 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div className="space-y-4">
          <BrandMark />
          {settings.tagline && <p className="max-w-xs text-sm text-muted-foreground">{settings.tagline}</p>}
          {socials.length > 0 && (
            <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
              {socials.map(([k, url]) => (
                <li key={k}>
                  <a href={url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                    {SOCIAL_LABELS[k.toLowerCase()] ?? k}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h2 className="eyebrow mb-4 font-sans">Stay</h2>
          <ul className="space-y-2.5 text-sm">
            <li><Link href="/rooms" className="text-muted-foreground hover:text-foreground">Rooms & suites</Link></li>
            <li><Link href="/dining" className="text-muted-foreground hover:text-foreground">Dining</Link></li>
            <li><Link href="/bookings" className="text-muted-foreground hover:text-foreground">Manage booking</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="eyebrow mb-4 font-sans">Hotel</h2>
          <ul className="space-y-2.5 text-sm">
            <li><Link href="/about" className="text-muted-foreground hover:text-foreground">About & policies</Link></li>
            <li className="text-muted-foreground">Check-in from {settings.checkInTime}</li>
            <li className="text-muted-foreground">Check-out by {settings.checkOutTime}</li>
          </ul>
        </div>

        <div>
          <h2 className="eyebrow mb-4 font-sans">Contact</h2>
          <ul className="space-y-3 text-sm">
            {(settings.address || settings.location) && (
              <li className="flex gap-2.5 text-muted-foreground"><MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /><span className="whitespace-pre-line">{[settings.address, settings.location].filter(Boolean).join('\n')}</span></li>
            )}
            {settings.phone && (
              <li><a href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`} className="flex gap-2.5 text-muted-foreground hover:text-foreground"><Phone className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{settings.phone}</a></li>
            )}
            {settings.email && (
              <li><a href={`mailto:${settings.email}`} className="flex gap-2.5 break-all text-muted-foreground hover:text-foreground"><Mail className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{settings.email}</a></li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t">
        <div className="container mx-auto flex flex-col gap-2 px-4 py-5 text-xs text-muted-foreground md:flex-row md:justify-between">
          <p>© {year} {settings.name}. All rights reserved.</p>
          <p>Prices shown in {settings.currency}.</p>
        </div>
      </div>
    </footer>
  );
};
