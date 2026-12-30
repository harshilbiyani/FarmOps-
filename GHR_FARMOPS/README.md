# AgriBridge AI web app

A responsive, connected frontend demo for the farmer-to-buyer journey, built with React, TypeScript, Vite, Radix Themes, and custom AgriBridge folk-print tokens.

## Run locally

Requirements: Node.js 22.12+ (tested with Node 24) and npm.

```sh
npm install
npm run dev
```

Open http://127.0.0.1:5173. Use `npm run build` for a production bundle and `npm test` for the domain tests.

## Backend connection

The Fastify API lives in `agribridge/apps/api` and is the only component that
writes operational data to Supabase. Configure its server-only credentials
before starting it:

```sh
Copy-Item agribridge/apps/api/.env.example agribridge/apps/api/.env
# Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, PUBLIC_APP_URL, and
# DATA_GOV_API_KEY in .env. DATA_GOV_API_KEY stays server-side.
npm run api:dev
```

Apply `supabase/migrations/20260918031313_agribridge_core_backend.sql`,
`supabase/migrations/20260919120000_live_mandi_prices.sql`, and
`supabase/seed.sql` to the target Supabase project before starting the API.
The API requires a signed-in user's bearer token for every operational route,
and the service-role/data.gov.in keys must never be added to a Vite environment
file. On startup, the API imports the latest seven days available for the
configured state and commodities, then refreshes once per day.

## Try the whole journey

1. In Farmer, add a harvest of up to 3,000 kg. Review its details and create it.
2. Open Mandi prices, select that harvest, compare all deductions, and request transport.
3. Switch the workspace selector to Transporter. Open Shipments, accept the job, confirm pickup, and mark arrival.
4. Switch to Buyer and confirm the received weight. A short receipt records a quantity discrepancy.
5. For a shipment in transit, switch to Operator, simulate a delay, and review and approve the sample bypass.
6. Return to Farmer. The shipment timeline reflects the other roles' actions.

Harvests and shipment history persist in localStorage. Theme preference also persists. To start over, remove the `agribridge-demo-v1` localStorage entry using your browser's developer tools. No application button deletes records silently.

## What's implemented

- Farmer overview with original Indian agricultural illustration, shipment summary, produce records, and market snapshot.
- Validated, two-step harvest creation, QR passport generation and download.
- Crop- and grade-dependent net-realization comparisons, with the overview mandi snapshot populated from the government data.gov.in feed when available.
- Transport request, driver availability and acceptance, loading, arrival, buyer receipt, and operator disruption/recovery workflow.
- A single shared local state and guarded domain transitions across role previews.
- Search, record filters, notifications, help, settings, light/dark appearance, responsive navigation, and offline status.
- Leaflet geographic map using OpenStreetMap tiles; the route and vehicle position are explicitly illustrative.

## Boundaries

This is a working frontend prototype, not a deployed logistics service. Freight, buyer commitments, and shipment data remain samples; authenticated profiles and government mandi prices are connected. The app does not contact drivers, make real bookings, process payments, or receive GPS. Role preview controls are not security controls.

OpenStreetMap supplies public basemap tiles when online; no user GPS is sent. The demo's route line is an illustrative polyline, not a navigable or traffic-aware route. Public tile usage must be reviewed before commercial scale. TomTom, data.gov.in, Supabase, Android, OTP and push notifications remain the subsequent integration work described in execution.md.

QRs encode the app's current origin and `/passport/:id`. On localhost they are useful for demonstrating QR generation; localStorage records are not shared across devices. A backend and hosted public origin are needed for distributed passports.

Browser storage is schema-validated at load. Malformed/old records fall back to the seed. These checks are for demo reliability; real authorization and transaction concurrency must be enforced by the backend.

## Code map

- `apps/web/src/domain.ts`: data contracts, sample records, market calculation, state transitions.
- `apps/web/src/domain.test.ts`: happy-path handoffs, role/state restrictions, receipt validation, recovery, and cost calculations.
- `apps/web/src/App.tsx`: routes, shared local state, role workspaces and screens.
- `apps/web/src/components.tsx`: Radix-based buttons, dialogs, badges, crop/status components, and lazy Leaflet map.
- `apps/web/src/folk-theme.css`: the shared typography, paper-surface, crop-medallion, responsive, and motion system.
- `apps/web/src/styles.css`: shared tokens, responsive rules, reduced-motion and dark theme.
- `docs/design-references.md`: observed components and how the named skills affected this build.

The production build is emitted to `apps/web/dist`. A static host must rewrite unknown routes to `index.html` for React Router deep links.
