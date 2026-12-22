'use client';

import type { ReactNode } from 'react';

export const PageHeader = ({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
}) => (
  <header className="border-b bg-muted/40">
    <div className="container mx-auto px-4 py-10 md:py-14">
      {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
      <h1 className="text-3xl font-semibold md:text-5xl">{title}</h1>
      {description && <p className="mt-3 max-w-2xl text-muted-foreground md:text-lg">{description}</p>}
      {children && <div className="mt-6">{children}</div>}
    </div>
  </header>
);
