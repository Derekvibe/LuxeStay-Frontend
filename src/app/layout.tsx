import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/inter';
import '@fontsource/playfair-display/500.css';
import '@fontsource/playfair-display/600.css';
import '@fontsource/playfair-display/700.css';
import './globals.css';
import { Providers } from './providers';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { CartSheet } from '@/components/CartSheet';
import { themeScript } from '@/contexts/ThemeContext';
import { buildThemeCss } from '@/lib/brand';
import { getBranch, getSettings, SITE_URL, summary } from '@/lib/server';

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const name = s?.name ?? 'Hotel';
  const description = summary(s?.description) || 'Book your stay directly with the hotel.';
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: s?.tagline ? `${name} — ${s.tagline}` : name, template: `%s · ${name}` },
    description,
    applicationName: name,
    icons: s?.logoUrl ? { icon: s.logoUrl, apple: s.logoUrl } : undefined,
    openGraph: {
      type: 'website',
      siteName: name,
      title: s?.tagline ? `${name} — ${s.tagline}` : name,
      description,
      images: s?.heroImageUrl ? [{ url: s.heroImageUrl }] : undefined,
    },
    twitter: { card: s?.heroImageUrl ? 'summary_large_image' : 'summary' },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const s = await getSettings();
  return { themeColor: s?.primaryColor ?? '#1B2A4A' };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const settings = await getSettings();
  const branch = await getBranch();
  // The hotel's colours are part of the first HTML, so the page never flashes default colours.
  const brandCss = settings ? buildThemeCss(settings.primaryColor, settings.accentColor) : null;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {brandCss && <style id="hotel-brand-theme" dangerouslySetInnerHTML={{ __html: brandCss }} />}
      </head>
      <body suppressHydrationWarning>
        <Providers initialSettings={settings} initialLocation={branch?.slug ?? null}>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main id="main" className="flex-1">
              {children}
            </main>
            <Footer />
            <CartSheet />
          </div>
        </Providers>
      </body>
    </html>
  );
}
