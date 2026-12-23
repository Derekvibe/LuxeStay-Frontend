# Frontend: the guest website

The public website guests use to:
- browse rooms and book them
- pay online
- see their bills
- reserve the lounge without staying at the hotel
- order food to their room or their lounge table

It's white-label: the name, logo, colours, locations, currency, menu and policies all come from the API, so no hotel's details live in this code.

| | |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack), React 19, strict TypeScript |
| UI | Tailwind CSS 3, shadcn/ui (Radix), lucide-react icons |
| Data | TanStack React Query 5 |
| Dev URL | http://localhost:8080 |
| Talks to | The API in [`../backend`](../backend), through this site's own `/api` proxy by default |

> Next.js 16 differs from older versions. Before writing Next-specific code, read the docs that ship with it in `node_modules/next/dist/docs/` (see `AGENTS.md`).

## Contents

- [Quick start](#quick-start)
- [Scripts](#scripts)
- [Environment variables](#environment-variables)
- [Pages](#pages)
- [Folder layout](#folder-layout)
- [How it fits together](#how-it-fits-together)
- [Features in detail](#features-in-detail)
- [Adding a page](#adding-a-page)
- [SEO, security and performance](#seo-security-and-performance)
- [Deploying](#deploying)
- [Troubleshooting](#troubleshooting)

## Quick start

```bash
# the API must be running (cd ../backend && npm run dev)
cd frontend
npm install
cp .env.example .env.local   # the defaults work for local development
npm run dev                  # http://localhost:8080
```

Create a guest account on the site to book. Demo data (rooms, menu, lounge spaces) comes from the API's seed.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server on port 8080 |
| `npm run build` | Production build (also typechecks) |
| `npm start` | Serves the production build on port 8080 |
| `npm run lint` | ESLint (`eslint-config-next`, React hooks rules) |
| `npm run typecheck` | `tsc --noEmit` |

## Environment variables

| Variable | Default | What it does |
|---|---|---|
| `API_URL` | `http://localhost:4000` | Where this site's **server** reaches the API: to render pages, and as the target of the `/api` proxy. Can be a private address |
| `NEXT_PUBLIC_API_URL` | empty | Leave **empty** (recommended). The browser then calls `/api` on this site and Next.js forwards it, so the sign-in cookie stays first-party. If you set it to the API's public address, add this site to the API's `CORS_ORIGINS` |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:8080` | The public address, used in the sitemap, canonical links and social previews |

`NEXT_PUBLIC_…` values are built into the pages, so rebuild after changing them.

## Pages

| Path | Page | Rendering |
|---|---|---|
| `/` | Home: hero and stay search, rooms and suites, about and facilities, a taste of the menu | Server-rendered, `schema.org/Hotel` data |
| `/rooms` | Rooms with a date and guest search and live availability | Server-rendered, then live in the browser |
| `/rooms/[slug]` | A room: gallery, features, price for your dates, booking form | Server-rendered, `schema.org/HotelRoom` data |
| `/dining` | The branch menu. Checked-in guests order to their room and seated lounge guests to their table; live order tracking | Server-rendered menu |
| `/lounge` | Lounge spaces: hours, party size, price; reserve a table or request a private space. `?space=slug` opens that space's booking panel | Server-rendered spaces. Shown in the menu only when the location has a lounge |
| `/bookings` | **My bookings**: stays (current, past, cancelled) and a **Lounge** tab with reservations, bills, payment and cancellation. `?tab=lounge&highlight=REF` jumps to one | Signed in |
| `/pay/[reference]` | Payment status. In test mode it also lets you simulate the provider | Signed in |
| `/account` | Profile and password | Signed in |
| `/auth` | Sign in and register. `?from=/path` returns there afterwards (same-site paths only) | |
| `/about` | About the hotel | Server-rendered |
| `/sitemap.xml`, `/robots.txt` | Every public page and room (and `/lounge` if any location has one) | |

Signed-in pages are wrapped in `RequireAuth` and marked `noindex`.

## Folder layout

```
src/
├─ app/                 routes (one folder per URL). page.tsx files load data on the server,
│                       then render a client view from src/views
│  ├─ layout.tsx        fonts, theme, brand colours as CSS variables, providers, navbar and footer
│  ├─ providers.tsx     React Query, auth, settings (brand + chosen location), cart, theme
│  └─ sitemap.ts · robots.ts
├─ views/               the page bodies (client components): Home, Rooms, RoomDetail, Dining,
│                       Lounge, MyBookings, Pay, Account, Auth, About, NotFound
├─ components/          Navbar, Footer, LocationPicker, CartSheet, RoomCard, ReservationCard,
│                       StatusBadge, StaySearchBar, PageHeader, RequireAuth, ui/ (shadcn)
├─ contexts/            AuthContext (session), SettingsContext (brand + location),
│                       CartContext (food cart in sessionStorage), ThemeContext
├─ lib/
│  ├─ api.ts            fetch wrapper: access token in memory, refresh on 401, errors, money format
│  ├─ queries.ts        every React Query hook (rooms, bookings, orders, lounge, payments)
│  ├─ orderTarget.ts    where a food order can go right now: your lounge table and/or your room
│  ├─ server.ts         server-only fetches for page rendering (cached briefly)
│  ├─ checkout.ts       sends the guest to the provider's checkout, or to /pay/[reference]
│  ├─ types.ts          the API's response types
│  └─ nav.tsx · brand.ts · utils.ts · query-client.ts
└─ hooks/use-toast.ts
```

## How it fits together

- **Data on the server, then in the browser.** A `page.tsx` fetches public data with `lib/server.ts`, puts it into a fresh React Query cache, and passes it down with `HydrationBoundary`. The client view reads the same query keys, so it renders straight away and refreshes in the background.
- **Location (branch).** The picker groups branches by state (or country) once they're in more than one, and shows each one's city or area (`lib/place.ts`). The footer, About page and `schema.org` address use the branch's street address plus "city, state, country". `SettingsContext` combines the brand with the chosen location: currency, time zone, check-in times, room service, `hasLounge`. The choice is saved in the `hotel-location` cookie, so the server renders the right branch. The picker only appears when there's more than one location.
- **Sign-in.** The access token is kept in memory only. The refresh token is an httpOnly cookie scoped to `/api/auth`. `lib/api.ts` refreshes once when a request gets 401 and retries it.
- **Money.** The API sends amounts in major units with a currency code. `formatMoney(value, currency)` formats them; `useMoney()` uses the current location's currency.
- **Payments.** Starting a payment returns a `Payment`. `startCheckout` opens the provider's https checkout, or `/pay/[reference]` in test mode. That page polls until the provider answers.

## Features in detail

**Booking a room.** Pick dates and guests to get a live quote. "Pay now" holds the room while you pay; "pay at the hotel" confirms straight away. Each option can be switched off in the console.

**Lounge reservations** (`views/Lounge.tsx`):
1. Each space card shows opening hours, sitting length, party size and the cost to reserve.
2. *Reserve a table* (or *Request to book* for private spaces) opens a side panel: date (up to 90 days ahead), number of guests, then the free start times from `/api/lounge/spaces/:id/availability`. Phone, occasion and notes are optional.
3. The panel says what happens next:
   - free tables are confirmed at once;
   - deposits and hire fees go to checkout;
   - private hire goes to the hotel to approve, with 48 hours to pay once approved.
4. Guests must be signed in. If they aren't, they're sent to `/auth` and come back to the same space.

**My bookings → Lounge** (`components/ReservationCard.tsx`):
- Each reservation shows its status, table and bill (hire fee, food and drink, payments, balance or credit).
- Guests can pay a deposit, fee or balance online, and cancel or withdraw before the start time. Anything already paid shows as a refund due.

**Ordering food** (`lib/orderTarget.ts`, `views/Dining.tsx`, `components/CartSheet.tsx`):
- A guest can order when they're seated in the lounge (a `SEATED` reservation at this location) or checked in to a room with room service on.
- If both apply, the cart asks where to bring the order.
- Table orders go on the table bill or are paid online. Room orders are charged to the room or paid online.
- The cart only keeps item ids and quantities. The server prices everything again.

## Adding a page

1. Create `src/app/<path>/page.tsx` (a server component). Export `generateMetadata` or `metadata`.
2. Put the UI in `src/views/<Name>.tsx` with `'use client'`.
3. Add any data hooks to `lib/queries.ts` and types to `lib/types.ts`, matching the API's serializers.
4. If the page should be fast for search engines, add a fetch to `lib/server.ts` and seed the query cache in `page.tsx` (see `app/lounge/page.tsx`).
5. Wrap anything that uses `useSearchParams` in `<Suspense>`.
6. Run `npm run lint && npm run typecheck`.

## SEO, security and performance

- Server-rendered pages include the hotel's name, descriptions and photos, Open Graph data, canonical links and `schema.org` markup. Private pages are `noindex`.
- `next.config.ts` sends security headers on every page:
  - `X-Frame-Options: DENY` and `frame-ancestors 'none'`
  - `nosniff`
  - a strict referrer policy and a Permissions-Policy
  - a CSP for `base-uri`, `form-action` and `object-src`
- It also removes `x-powered-by`.
- The `/api`, `/static` and `/uploads` proxy keeps cookies first-party. Behind it, set the API's `TRUST_PROXY` so rate limits count real visitors.
- Cloudinary sends each device the best image format at the width it needs.

## Deploying

Runs on Vercel or any Node host (`npm run build && npm start`).

- Root directory: `frontend`
- Environment: `API_URL` (the API's address), `NEXT_PUBLIC_SITE_URL` (this site's public address). Leave `NEXT_PUBLIC_API_URL` empty.
- On the API: include this site's origin in `CORS_ORIGINS`, and count the Next.js proxy in `TRUST_PROXY`.
- Redeploy after the API gains new features. Types and pages are built into the bundle.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| Page renders but shows "Couldn't load…" | `API_URL` is wrong or the API is down. Check `<API_URL>/api/health` |
| Signed out after every refresh | `NEXT_PUBLIC_API_URL` is set to a different domain, so the cookie is third-party; leave it empty |
| No Lounge link in the menu | The chosen location has no active lounge spaces. Add them in the console under **Lounge spaces** |
| Can't order food | The guest isn't seated in the lounge or checked in, or is looking at a different location |
| Wrong branch after switching | The `hotel-location` cookie is blocked; the site then falls back to the first branch |
