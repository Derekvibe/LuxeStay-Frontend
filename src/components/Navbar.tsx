'use client';

import { useState } from 'react';
import Link from 'next/link';
import { NavLink } from '@/lib/nav';
import { useRouter } from 'next/navigation';
import { CalendarCheck, LogOut, Menu, ShoppingBag, UserRound, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { useSettings } from '@/contexts/SettingsContext';
import { ThemeToggle } from './ThemeToggle';
import { BrandMark } from './BrandMark';
import { LocationPicker } from './LocationPicker';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

export const Navbar = () => {
  const { isAuthenticated, user, logout } = useAuth();
  const { settings, branch } = useSettings();
  const { count, setOpen } = useCart();
  const router = useRouter();
  const navigate = (href: string) => router.push(href);
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = [
    { to: '/rooms', label: 'Rooms' },
    { to: '/dining', label: settings.roomServiceEnabled ? 'Dining & room service' : 'Dining' },
    ...(branch?.hasLounge ? [{ to: '/lounge', label: 'Lounge' }] : []),
    { to: '/about', label: 'About' },
    ...(isAuthenticated ? [{ to: '/bookings', label: 'My bookings' }] : []),
  ];

  const signOut = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'relative rounded-md px-3 py-2 text-sm font-medium transition-colors hover:text-foreground',
      isActive ? 'text-foreground after:absolute after:inset-x-3 after:-bottom-[13px] after:h-0.5 after:bg-primary' : 'text-muted-foreground',
    );

  return (
    <header className="sticky top-0 z-50 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <div className="container mx-auto flex h-16 items-center justify-between gap-4 px-4">
        <BrandMark />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {links.map((l) => (
            <NavLink key={l.to} href={l.to} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <LocationPicker className="hidden md:flex" />
          {count > 0 && (
            <Button variant="ghost" size="icon" className="relative" onClick={() => setOpen(true)} aria-label={`Room service cart, ${count} items`}>
              <ShoppingBag className="h-5 w-5" />
              <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
                {count}
              </span>
            </Button>
          )}
          <ThemeToggle />

          {isAuthenticated ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="hidden gap-2 lg:inline-flex">
                  <UserRound className="h-4 w-4" />
                  <span className="max-w-[10rem] truncate">{user?.name.split(' ')[0]}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <p className="truncate text-sm font-medium">{user?.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/bookings"><CalendarCheck className="mr-2 h-4 w-4" />My bookings</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/account"><UserRound className="mr-2 h-4 w-4" />Account</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={signOut}>
                  <LogOut className="mr-2 h-4 w-4" />Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild size="sm" className="hidden lg:inline-flex">
              <Link href="/auth">Sign in</Link>
            </Button>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileOpen((o) => !o)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <nav id="mobile-nav" className="border-t lg:hidden" aria-label="Main">
          <div className="container mx-auto flex flex-col gap-1 px-4 py-4">
            <LocationPicker className="mb-2 w-full md:hidden" />
            {links.map((l) => (
              <NavLink
                key={l.to}
                href={l.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn('rounded-md px-3 py-2.5 text-base font-medium', isActive ? 'bg-muted text-foreground' : 'text-muted-foreground')
                }
              >
                {l.label}
              </NavLink>
            ))}
            <div className="mt-2 border-t pt-3">
              {isAuthenticated ? (
                <div className="flex flex-col gap-2">
                  <NavLink href="/account" onClick={() => setMobileOpen(false)} className="rounded-md px-3 py-2.5 text-base font-medium text-muted-foreground">
                    Account · {user?.name}
                  </NavLink>
                  <Button variant="outline" onClick={signOut} className="gap-2">
                    <LogOut className="h-4 w-4" /> Sign out
                  </Button>
                </div>
              ) : (
                <Button asChild className="w-full">
                  <Link href="/auth" onClick={() => setMobileOpen(false)}>Sign in</Link>
                </Button>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
};
