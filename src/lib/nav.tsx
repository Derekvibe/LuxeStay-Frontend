'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ComponentProps, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

type NavLinkProps = Omit<ComponentProps<typeof Link>, 'href' | 'className' | 'children'> & {
  href: string;
  /** Only active on exactly this path (not its sub-pages). */
  end?: boolean;
  className?: string | ((state: { isActive: boolean }) => string);
  children?: ReactNode;
};

/** A link that knows whether it points at the current page. */
export function NavLink({ href, end, className, children, ...rest }: NavLinkProps) {
  const pathname = usePathname() ?? '/';
  const isActive = end || href === '/' ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={isActive ? 'page' : undefined}
      className={typeof className === 'function' ? className({ isActive }) : className}
      {...rest}
    >
      {children}
    </Link>
  );
}

export const Spinner = ({ className = 'min-h-[50vh]' }: { className?: string }) => (
  <div className={`grid place-items-center ${className}`} role="status" aria-label="Loading">
    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
  </div>
);

/** Client-side redirect (for pages that depend on who is signed in). */
export function Redirect({ to }: { to: string }) {
  const router = useRouter();
  useEffect(() => {
    router.replace(to);
  }, [router, to]);
  return <Spinner />;
}

/** Only same-site paths are allowed as "come back here after signing in". */
export function safeReturnPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return null;
  return value;
}
