# Crowd Management System

**Live demo:** https://crowd-management-system-beta.vercel.app

Frontend for the Kloudspot UI Engineer task — live occupancy, footfall, dwell time, demographics and visitor entry/exit records.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · shadcn/ui-style components (Radix) · Recharts · TanStack Query · Socket.IO client

## Features
- **Login**: login ID + password, show/hide toggle, inline errors, redirect to the page you came from.
- **Secure session**: the JWT is stored in an `httpOnly` cookie set by a Next.js route handler. It is never put in `localStorage` and never logged. All backend calls go through `/api/backend/*`, which adds the `Authorization` header on the server and only allows the documented endpoints.
- **Route guard**: `src/proxy.ts` sends signed-out users to `/login`. A `401` from the API clears the session.
- **Overview dashboard**
  - KPI cards for live occupancy, footfall and average dwell time, each compared with the previous period
  - Occupancy time-series with a LIVE marker
  - Gender donut and male/female trend chart
  - Range presets (Today / Yesterday / 7 days), shown in the site's timezone
- **Crowd Entries**: paginated table (10/25/50 rows, page numbers with ellipsis) showing who is still **Inside**, dwell time as HH:MM, and a filter for the current page.
- **Real-time (Socket.IO)**
  - Live occupancy updates the KPI card and the chart
  - Alerts appear in the bell popover, and high-severity alerts also show a toast
  - A connection indicator shows Live / Offline
- **Site switcher**: reads `GET /api/sites` and remembers your choice. Loading, empty and error states are handled everywhere.

## Run locally
```bash
npm install
cp .env.example .env.local   # Windows: copy .env.example .env.local
npm run dev                  # http://localhost:3000
```

## Tests
```bash
npm test               # Jest + React Testing Library
npm run test:coverage
```
The tests cover the login form (masking and toggle, validation, inline server errors, redirects, open-redirect guard), the route guard, pagination, KPI cards, the timezone-aware date windows and the API response normalizers.

## Deploy (Vercel)
Import the repo into Vercel, add the variables from `.env.example`, and deploy. Netlify and Render work the same way. The app needs a Node runtime because of the route handlers, so it can't be hosted on GitHub Pages.

## Structure
```
src/
  proxy.ts                     route guard
  app/login                    login screen
  app/(app)/dashboard          overview
  app/(app)/entries            crowd entries
  app/api/auth/*               login / logout / session (httpOnly cookie)
  app/api/backend/[...path]    authenticated proxy to the backend
  components/ui                shadcn-style primitives
  components/dashboard         KPI card, charts, states
  components/providers         query client, site + Socket.IO context
  lib                          api client, response normalizers, tz-aware time utils
```

## Notes
- The Swagger spec doesn't define a schema for the occupancy/demographics responses, so `lib/normalize.ts` parses them defensively (it accepts `buckets`/`data` arrays and common field names).
- The entry/exit response has no gender field (confirmed in the Figma comments), so the Sex column shows it only when the backend sends one.
- Socket event names can be set through env vars. Any event whose name contains `alert` or `occupancy` is handled either way.
