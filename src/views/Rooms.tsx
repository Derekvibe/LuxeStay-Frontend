'use client';

import { BedDouble } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader';
import { StaySearchBar } from '@/components/StaySearchBar';
import { RoomCard } from '@/components/RoomCard';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { formatDate, staySearchFrom, useRooms } from '@/lib/queries';
import { useSettings } from '@/contexts/SettingsContext';
import { ApiRequestError } from '@/lib/api';
import { shortPlace as place } from '@/lib/place';

const Rooms = () => {
  const params = useSearchParams();
  const router = useRouter();
  const setParams = (next: Record<string, string>) => {
    const q = new URLSearchParams(next).toString();
    router.push(q ? `/rooms?${q}` : '/rooms', { scroll: false });
  };
  const search = staySearchFrom(params);

  const { branch, multiLocation } = useSettings();
  const { data: rooms, isLoading, error, refetch } = useRooms({ ...search, branch: branch?.slug });
  const dated = !!search.checkIn;
  const sorted = [...(rooms ?? [])].sort((a, b) => {
    if (!dated) return 0;
    return Number(b.availability?.available) - Number(a.availability?.available);
  });
  const availableCount = rooms?.filter((r) => r.availability?.available).length ?? 0;

  return (
    <>
      <PageHeader
        eyebrow="Rooms & suites"
        title="Find your room"
        description={`${multiLocation && branch ? `${branch.name}${place(branch) ? `, ${place(branch)}` : ''}. ` : ''}Choose your dates to see live availability and the total for your stay.`}
      >
        <StaySearchBar
          key={params.toString()}
          initial={search}
          compact
          onSearch={(s) => setParams({ checkIn: s.checkIn, checkOut: s.checkOut, guests: String(s.guests) })}
        />
      </PageHeader>

      <section className="container mx-auto px-4 py-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3" aria-live="polite">
          {dated && rooms ? (
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{availableCount} of {rooms.length}</span> room types available ·{' '}
              {formatDate(search.checkIn!, { weekday: undefined })} – {formatDate(search.checkOut!, { weekday: undefined })}
              {search.guests ? ` · ${search.guests} ${search.guests === 1 ? 'guest' : 'guests'}` : ''}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">{rooms ? `${rooms.length} room types` : '\u00a0'}</p>
          )}
          {dated && (
            <Button variant="ghost" size="sm" onClick={() => setParams({})}>Clear dates</Button>
          )}
        </div>

        {error ? (
          <div className="rounded-xl border p-10 text-center">
            <p className="font-medium">Couldn’t load rooms</p>
            <p className="mt-1 text-sm text-muted-foreground">{error instanceof ApiRequestError ? error.message : 'Please check your connection.'}</p>
            <Button className="mt-4" variant="outline" onClick={() => refetch()}>Try again</Button>
          </div>
        ) : isLoading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-[26rem] rounded-xl" />)}
          </div>
        ) : sorted.length === 0 ? (
          <div className="rounded-xl border p-12 text-center">
            <BedDouble className="mx-auto mb-3 h-8 w-8 text-muted-foreground" aria-hidden />
            <p className="font-medium">No rooms match</p>
            <p className="mt-1 text-sm text-muted-foreground">Try fewer guests or different dates.</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {sorted.map((room) => <RoomCard key={room.id} room={room} search={search} />)}
          </div>
        )}
      </section>
    </>
  );
};

export default Rooms;
