'use client';

import { ArrowRight, Clock, ConciergeBell, CreditCard, UtensilsCrossed } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { StaySearchBar } from '@/components/StaySearchBar';
import { RoomCard } from '@/components/RoomCard';
import { useSettings, useMoney } from '@/contexts/SettingsContext';
import { useMenu, useRooms } from '@/lib/queries';
import { responsive } from '@/lib/images';

const Home = () => {
  const money = useMoney();
  const { settings, branch } = useSettings();
  const rooms = useRooms({ branch: branch?.slug });
  const menu = useMenu(branch?.slug);
  const featured = (rooms.data ?? []).slice(0, 3);
  const dishes = (menu.data ?? []).flatMap((c) => c.items).filter((i) => i.isAvailable && i.imageUrl).slice(0, 4);
  const fromPrice = rooms.data?.length ? Math.min(...rooms.data.map((r) => r.pricePerNight)) : null;

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden">
        {settings.heroImageUrl ? (
          <img {...responsive(settings.heroImageUrl, 'full')} alt="" fetchPriority="high" className="absolute inset-0 -z-10 h-full w-full object-cover" />
        ) : (
          <div className="absolute inset-0 -z-10 bg-gradient-luxury" aria-hidden />
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/55 via-black/35 to-black/70" aria-hidden />
        <div className="container mx-auto flex min-h-[78vh] flex-col justify-end px-4 pb-14 pt-28 md:pb-20">
          <div className="max-w-3xl animate-fade-in text-white">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-white/80">Welcome to {settings.name}</p>
            <h1 className="text-4xl font-semibold leading-[1.05] md:text-6xl lg:text-7xl">
              {settings.tagline || settings.name}
            </h1>
            {fromPrice !== null && (
              <p className="mt-5 text-lg text-white/85">Rooms from {money(fromPrice)} a night.</p>
            )}
          </div>
          <StaySearchBar className="mt-10 max-w-4xl" />
        </div>
      </section>

      {/* Why book direct */}
      <section className="border-b">
        <div className="container mx-auto grid gap-6 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: CreditCard, title: settings.payments.online ? 'Pay online or at the hotel' : 'Pay at the hotel', body: 'Choose what suits you when you book.' },
            { icon: Clock, title: `Check-in from ${settings.checkInTime}`, body: `Check-out by ${settings.checkOutTime}.` },
            { icon: ConciergeBell, title: 'Manage your stay', body: 'See your bill and booking any time.' },
            { icon: UtensilsCrossed, title: settings.roomServiceEnabled ? 'Room service in-app' : 'On-site dining', body: settings.roomServiceEnabled ? 'Order to your room once checked in.' : 'See the menu before you arrive.' },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="flex gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <p className="font-medium">{title}</p>
                <p className="text-sm text-muted-foreground">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Rooms */}
      <section className="section">
        <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="eyebrow mb-3">Stay</p>
            <h2 className="text-3xl font-semibold md:text-4xl">Rooms & suites</h2>
          </div>
          <Button asChild variant="outline" className="gap-2 self-start md:self-auto">
            <Link href="/rooms">All rooms <ArrowRight className="h-4 w-4" /></Link>
          </Button>
        </div>
        {rooms.isLoading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-[26rem] rounded-xl" />)}
          </div>
        ) : featured.length ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((room) => <RoomCard key={room.id} room={room} />)}
          </div>
        ) : (
          <p className="text-muted-foreground">Rooms will be listed here soon.</p>
        )}
      </section>

      {/* About */}
      {settings.description && (
        <section className="bg-muted/40">
          <div className="section grid items-center gap-10 lg:grid-cols-2">
            <div>
              <p className="eyebrow mb-3">About us</p>
              <h2 className="mb-5 text-3xl font-semibold md:text-4xl">{settings.name}</h2>
              <p className="whitespace-pre-line text-lg leading-relaxed text-muted-foreground line-clamp-[8]">{settings.description}</p>
              <Button asChild variant="link" className="mt-4 h-auto gap-2 px-0 text-base">
                <Link href="/about">Our story & policies <ArrowRight className="h-4 w-4" /></Link>
              </Button>
            </div>
            {settings.amenities.length > 0 && (
              <ul className="grid grid-cols-2 gap-4">
                {settings.amenities.slice(0, 4).map((a) => (
                  <li key={a.name} className="relative aspect-square overflow-hidden rounded-xl bg-muted">
                    {a.imageUrl && <img {...responsive(a.imageUrl, 'grid3')} sizes="(min-width: 1024px) 25vw, 50vw" alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />}
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-4 pt-10 font-medium text-white">
                      {a.name}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* Dining */}
      {dishes.length > 0 && (
        <section className="section">
          <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="eyebrow mb-3">Dining</p>
              <h2 className="text-3xl font-semibold md:text-4xl">From our kitchen</h2>
              <p className="mt-3 max-w-xl text-muted-foreground">
                {settings.roomServiceEnabled
                  ? 'Staying with us? Order from the menu and we’ll bring it to your room.'
                  : 'A taste of what’s on the menu.'}
              </p>
            </div>
            <Button asChild variant="outline" className="gap-2 self-start md:self-auto">
              <Link href="/dining">See the menu <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </div>
          <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {dishes.map((d) => (
              <li key={d.id} className="overflow-hidden rounded-xl border bg-card">
                <img {...responsive(d.imageUrl, 'grid3')} sizes="(min-width: 1024px) 25vw, 50vw" alt="" loading="lazy" decoding="async" className="aspect-[4/3] w-full object-cover" />
                <div className="flex items-start justify-between gap-3 p-4">
                  <p className="font-medium leading-snug">{d.name}</p>
                  <p className="text-sm text-muted-foreground tabular-nums">{money(d.price)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* CTA */}
      <section className="bg-primary text-primary-foreground">
        <div className="container mx-auto flex flex-col items-start justify-between gap-6 px-4 py-14 md:flex-row md:items-center">
          <div>
            <h2 className="text-3xl font-semibold">Ready when you are</h2>
            <p className="mt-2 opacity-80">Check live availability and book in under a minute.</p>
          </div>
          <Button asChild size="lg" variant="secondary" className="gap-2">
            <Link href="/rooms">Find a room <ArrowRight className="h-4 w-4" /></Link>
          </Button>
        </div>
      </section>
    </>
  );
};

export default Home;
