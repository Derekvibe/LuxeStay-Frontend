'use client';

import { Button } from '@/components/ui/button';
import Link from 'next/link';

const NotFound = () => {
  return (
    <div className="grid min-h-[70vh] place-items-center px-4">
      <div className="space-y-5 text-center">
        <p className="eyebrow">Error 404</p>
        <h1 className="text-4xl font-semibold md:text-5xl">We couldn’t find that page</h1>
        <p className="mx-auto max-w-md text-muted-foreground">It may have moved, or the link may be out of date.</p>
        <div className="flex justify-center gap-3">
          <Button asChild><Link href="/">Go home</Link></Button>
          <Button asChild variant="outline"><Link href="/rooms">Browse rooms</Link></Button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
