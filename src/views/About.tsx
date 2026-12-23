'use client';

import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/PageHeader';
import { useSettings } from '@/contexts/SettingsContext';
import { responsive } from '@/lib/images';

const About = () => {
  const { settings } = useSettings();

  return (
    <>
      <PageHeader eyebrow="About" title={settings.name} description={settings.tagline} />

      <section className="container mx-auto grid gap-12 px-4 py-14 lg:grid-cols-[1.3fr_1fr]">
        <div>
          {settings.description ? (
            <p className="whitespace-pre-line text-lg leading-relaxed text-muted-foreground">{settings.description}</p>
          ) : (
            <p className="text-muted-foreground">More about us coming soon.</p>
          )}

          {settings.amenities.length > 0 && (
            <div className="mt-12">
              <h2 className="mb-5 text-2xl font-semibold">Facilities</h2>
              <ul className="grid gap-4 sm:grid-cols-2">
                {settings.amenities.map((a) => (
                  <li key={a.name} className="overflow-hidden rounded-xl border bg-card">
                    {a.imageUrl && <img {...responsive(a.imageUrl, 'grid3')} alt="" loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover" />}
                    <p className="p-4 font-medium">{a.name}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-xl border bg-card p-6">
            <h2 className="mb-4 text-xl font-semibold">Visit & contact</h2>
            <ul className="space-y-4 text-sm">
              {(settings.address || settings.location) && <li className="flex gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden /><span className="whitespace-pre-line">{[settings.address, settings.location].filter(Boolean).join('\n')}</span></li>}
              {settings.phone && <li className="flex gap-3"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden /><a className="hover:underline" href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`}>{settings.phone}</a></li>}
              {settings.email && <li className="flex gap-3"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden /><a className="break-all hover:underline" href={`mailto:${settings.email}`}>{settings.email}</a></li>}
              <li className="flex gap-3"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden /><span>Check-in from {settings.checkInTime} · Check-out by {settings.checkOutTime}</span></li>
            </ul>
          </div>

          {settings.cancellationPolicy && (
            <div className="rounded-xl border bg-card p-6">
              <h2 className="mb-3 text-xl font-semibold">Cancellation policy</h2>
              <p className="whitespace-pre-line text-sm text-muted-foreground">{settings.cancellationPolicy}</p>
            </div>
          )}

          <div className="rounded-xl border bg-card p-6">
            <h2 className="mb-3 text-xl font-semibold">Payments</h2>
            <p className="text-sm text-muted-foreground">
              {settings.payments.online && settings.payments.payAtHotel
                ? 'Pay securely online when you book, or pay at the hotel when you arrive.'
                : settings.payments.online
                  ? 'Payment is taken securely online when you book.'
                  : 'Pay at the hotel when you arrive.'}{' '}
              All prices are in {settings.currency}.
            </p>
          </div>

          <Button asChild size="lg" className="w-full"><Link href="/rooms">Check availability</Link></Button>
        </aside>
      </section>
    </>
  );
};

export default About;
