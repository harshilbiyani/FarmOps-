# AgriBridge AI: Technical Execution Plan

## Product to build

AgriBridge AI is a shared post-harvest logistics platform for India. A farmer logs produce, compares destinations using mandi prices and routing, requests a vehicle, tracks the trip, and records delivery with the buyer. A transporter completes the pickup-to-delivery workflow. An operator resolves exceptions.

The central product object is the **shipment**. Every role sees the same shipment timeline, with access limited to its legitimate data.

```mermaid
flowchart LR
  A[Farmer creates crop batch] --> B[QR produce passport]
  B --> C[Compare mandi and buyer options]
  C --> D[Create shipment request]
  D --> E[Transporter accepts job]
  E --> F[Pickup and QR handoff]
  F --> G[Live GPS, route, and ETA]
  G --> H{Delivery risk?}
  H -- No --> I[Buyer receipt and closure]
  H -- Yes --> J[Operator recovery decision]
  J --> G
```

## Product priorities

1. **Farmer:** log harvest, understand destination options, accept transport, track delivery.
2. **Transporter:** accept a job, execute pickup, share GPS, and prove delivery.
3. **Buyer:** see incoming produce and confirm receipt.
4. **Operator:** see delays, investigate them, and approve recovery action.

The hackathon proves this end-to-end journey using stable seeded data where an external service is unavailable. The commercial path replaces those fallbacks with live integrations and operational controls.

## Design direction

The visual identity combines the two supplied references:

- **Indian folk-art language:** crop greens, marigold, ochre, vermilion, rice-paper backgrounds, hand-drawn botanical forms, regional patterns, farmers, fields, produce, mandis, and goods vehicles.
- **Immersive composition:** illustrated full-bleed entry screens, a restrained translucent content panel, large readable type, and high-contrast actions.

This must not become a decorative dashboard. The landing page, onboarding, QR passport, empty states, and delivery success moments can use full illustration. Maps, forms, active-trip screens, and control-tower views use a clean operational layout with small folk-art details only.

| Token | Use | Color |
| --- | --- | --- |
| Rice paper | Main surface | `#FFF9E8` |
| Crop green | Primary actions | `#146B45` |
| Leaf green | Support state | `#4D9C5D` |
| Tender leaf | Soft surface | `#DCE9B8` |
| Marigold | Highlight | `#F7C948` |
| Ochre | Warning | `#D98B24` |
| Vermilion | Critical state | `#D94A35` |
| Deep forest | Text and outlines | `#173D2A` |

Use Noto Sans and Noto Sans Devanagari initially so the product is ready for Indian language expansion. Final logo and display typography can refine the brand later.

## Technical stack

| Layer | Choice | Why |
| --- | --- | --- |
| Web | React, TypeScript, Vite, React Router, Tailwind CSS | Responsive Farmer, Buyer, and Operator workspaces |
| Android | Flutter, Dart, Riverpod | Camera, QR scanning, offline queue, background GPS, future iOS option |
| API | Node.js, TypeScript, Fastify, Zod | Fast typed APIs, validation, role checks, integration boundary |
| Database and auth | Supabase Auth, PostgreSQL, PostGIS | Phone sign-in, real-time data, spatial matching, row-level security |
| Realtime | Supabase Realtime | Shipment status, location, and alert updates |
| Maps and routing | TomTom Maps, Routing, Traffic APIs | Route options, traffic ETA, map rendering |
| Mandi prices | data.gov.in | Source data with normalized cache and freshness timestamp |
| Notifications | Firebase Cloud Messaging | Android job, delay, pickup, and delivery alerts |
| Files | Supabase Storage | Crop photos, loading proof, delivery proof via signed URLs |
| Jobs | Node worker or Supabase Edge Functions | Price refresh, risk checks, ETA updates, notification dispatch |
| Monitoring | Sentry plus structured logs | Trace errors and failed shipment actions |

```mermaid
flowchart TB
  WEB[React web app] --> API[Fastify API]
  ANDROID[Flutter Android app] --> API
  WEB <--> REALTIME[Supabase Realtime]
  ANDROID <--> REALTIME
  API --> DB[(PostgreSQL + PostGIS)]
  API --> STORE[Supabase Storage]
  API --> TOMTOM[TomTom]
  API --> MANDI[data.gov.in]
  WORKER[Background worker] --> DB
  WORKER --> TOMTOM
  WORKER --> MANDI
  ANDROID --> GPS[Android location service]
  GPS --> API
```

Clients never receive a Supabase service-role key. The Fastify API owns privileged integrations and validates every write using Zod, authenticated role, and resource ownership.

## Repository structure

```text
agribridge/
  apps/
    web/                         # React app
      src/features/
        farmer/ transporter/ buyer/ operator/
        shipments/ maps/ auth/
    mobile/                      # Flutter app
      lib/features/
        farmer/ transporter/ shipments/ tracking/
      lib/core/ lib/design_system/
    api/                         # Fastify API
      src/modules/
        auth/ batches/ market/ matching/ shipments/
        tracking/ recovery/ notifications/
  packages/
    contracts/                   # Zod request and response schemas
    design-tokens/               # Shared color, spacing, type, status tokens
  supabase/
    migrations/ seed.sql functions/
  docs/
    api/ demo/
  execution.md
```

The API exposes OpenAPI from Zod contracts. Flutter uses generated or manually maintained typed DTOs from that API contract.

## Database design

| Table | Essential fields |
| --- | --- |
| `profiles` | `id`, `role`, `full_name`, `phone`, `language` |
| `farms` | `id`, `farmer_id`, `name`, `location`, `address` |
| `produce_batches` | `id`, `farmer_id`, `crop`, `variety`, `quantity_kg`, `grade`, `harvested_at`, `status` |
| `produce_passports` | `batch_id`, `public_token`, `qr_payload` |
| `market_prices` | `commodity`, `market_name`, `location`, `modal_price`, `unit`, `observed_at`, `source` |
| `buyer_demands` | `buyer_id`, `crop`, `quantity_kg`, `target_price`, `delivery_location`, `due_at`, `status` |
| `vehicles` | `transporter_id`, `type`, `capacity_kg`, `refrigerated`, `availability` |
| `shipments` | `batch_id`, `buyer_id`, `vehicle_id`, `origin`, `destination`, `status`, planned timestamps |
| `shipment_plans` | `shipment_id`, market or buyer, price, freight, ETA, spoilage cost, net value, recommended flag |
| `shipment_events` | `shipment_id`, event type, actor, payload, timestamp |
| `vehicle_locations` | `shipment_id`, `vehicle_id`, point, captured time, speed, validity |
| `delivery_confirmations` | `shipment_id`, accepted quantity, proof path, notes, receiver, timestamp |
| `audit_logs` | actor, action, target, payload, previous hash, hash, timestamp |

Enable Row Level Security on every table. Add PostGIS GIST indexes for nearby vehicle, farm, mandi, and buyer queries. Add indexes for active shipment status and shipment-event timeline queries.

## API surface

| Endpoint | Role | Purpose |
| --- | --- | --- |
| `POST /v1/batches` | Farmer | Create crop batch |
| `POST /v1/batches/:id/passport` | Farmer | Create or retrieve QR passport |
| `GET /v1/batches/:id/destinations` | Farmer, Operator | Compare mandi and buyer options |
| `POST /v1/shipments` | Farmer | Create shipment request from selected option |
| `GET /v1/shipments/:id` | Authorized role | Read role-filtered shipment detail |
| `POST /v1/shipments/:id/vehicle-offers` | Operator or matcher | Offer a job to a transporter |
| `POST /v1/vehicle-offers/:id/accept` | Transporter | Accept job |
| `POST /v1/shipments/:id/events` | Assigned participant | Record pickup, loading, delay, arrival, or issue |
| `POST /v1/telemetry/location` | Assigned transporter | Submit validated location ping |
| `POST /v1/shipments/:id/delivery-confirmations` | Buyer | Confirm receipt and evidence |
| `GET /v1/operator/alerts` | Operator | List delays and other exceptions |
| `POST /v1/shipments/:id/recovery-decisions` | Operator | Approve reroute or recovery action |
| `GET /public/passports/:token` | Public | Return permission-safe passport information |

### Destination calculation

For each possible market or buyer:

```text
net_realization =
  (price_per_kg * quantity_kg)
  - estimated_freight
  - market_fees
  - estimated_spoilage_cost
```

Return all inputs, source timestamps, and the recommendation. Do not expose an unexplained score.

## GPS and realtime implementation

1. The transporter starts a confirmed trip.
2. Flutter requests foreground and background location permission with clear purpose text.
3. The app captures a location every 30 seconds or after material movement.
4. It stores points locally when offline, then syncs them when connection returns.
5. The API verifies active assignment, timestamp order, coordinate bounds, and plausible speed using Haversine distance.
6. Valid points are stored, broadcast through Supabase Realtime, and used by a controlled ETA recalculation job.
7. Invalid or implausible points become an operator-visible alert.

GPS history is visible only to people authorized for the shipment.

## Screen-by-screen UX map

### Farmer

| Route | Screen | Must contain |
| --- | --- | --- |
| `/farmer/home` | Farmer Home | active shipment, next action, market opportunity, recent batches |
| `/farmer/batches/new` | Add Harvest | crop, quantity, grade, harvest date, map picker, photo, review |
| `/farmer/batches/:id` | Produce Passport | QR, batch evidence, timeline, safe share link |
| `/farmer/batches/:id/destinations` | Compare Destinations | map, options, price and cost breakdown, select plan |
| `/farmer/shipments/:id/offer` | Vehicle Offer | vehicle, price, pickup ETA, reliability, accept or decline |
| `/farmer/shipments/:id` | Shipment Tracker | map, ETA, timeline, escalation action |

### Transporter

| Route | Screen | Must contain |
| --- | --- | --- |
| `/transporter/home` | Transporter Home | availability state, offers, active trip, completed work |
| `/transporter/offers/:id` | Job Offer | crop care requirements, pickup, destination, payload, payout, accept or decline |
| `/transporter/shipments/:id/pickup` | Pickup Checklist | QR scan, arrival, quantity check, load photo, load confirmation |
| `/transporter/shipments/:id/trip` | Active Trip | navigation launch, status actions, ETA, issue reporting |
| `/transporter/shipments/:id/delivery` | Delivery Checklist | buyer scan, proof, delivered quantity, complete trip |

### Buyer and Operator

| Route | Screen | Must contain |
| --- | --- | --- |
| `/buyer/home` | Incoming Supply | expected deliveries, ETA, receipt queue |
| `/buyer/shipments/:id/receive` | Receive Delivery | passport, accepted quantity, issue or acceptance |
| `/operator/tower` | Control Tower | map, active shipments, attention queue, filters |
| `/operator/shipments/:id` | Shipment Detail | timeline, route, plan calculation, contacts, audit trail |
| `/operator/shipments/:id/recovery` | Recovery Decision | reroute, reassignment, alternate buyer, operator approval |

## First screen: Farmer Home

Build `/farmer/home` first. It should answer, within seconds: what is happening to my produce, what should I do now, and where could I earn more.

1. Header with AgriBridge mark, notification count, and language control.
2. Persistent primary action: **Add harvest**.
3. Active Shipment panel with a mini-map, clear status, delivery or driver ETA, and **Track shipment**.
4. Market Opportunity panel with a concise recommendation, expected net value, and **Compare markets**.
5. Recent Batches list with crop, quantity, status, and QR shortcut.
6. Support action and an offline-sync state only when relevant.

On Android the layout is vertically stacked with a persistent Add Harvest action. On desktop, Active Shipment and Market Opportunity occupy the opening two-column area.

Required states: first-use empty, draft batch, waiting for match, active shipment, delayed shipment, offline or stale price data.

## Build sequence

### Foundation

1. Initialize the monorepo, environment templates, linting, formatting, type checks, and CI.
2. Implement design tokens for web and Flutter.
3. Create Supabase migrations, roles, RLS policies, storage buckets, and realistic demo seed data.
4. Build phone-login-ready authentication. Use a documented demo-login shortcut only if OTP setup delays the demo.

### Core flow

1. Build Farmer Home, Add Harvest, Produce Passport, and destination comparison.
2. Build shipment request, vehicle offer, and transporter acceptance.
3. Build pickup, active trip, and delivery confirmation.
4. Add shipment events, realtime timeline, and role-specific notifications.

### Integrations and recovery

1. Implement `MandiPriceProvider` to cache and normalize price data with fallback seed data.
2. Implement `RoutingProvider` for three route alternatives, ETA, distance, and traffic state.
3. Implement GPS queue, API validation, map updates, and ETA recomputation.
4. Add deterministic delay and shelf-life rules for the hackathon.
5. Build the Operator recovery panel and send approved route updates to the transporter.

### Polish and verification

1. Add loading, empty, error, delayed, and offline states.
2. Verify role authorization by attempting cross-user URL access.
3. Verify 360px Android layouts, keyboard navigation, contrast, and reduced motion.
4. Rehearse the seeded demo without relying on external API availability.

## Hackathon demo scenario

1. Ravi in Nashik creates a batch of 1,500 kg tomatoes.
2. AgriBridge produces a QR passport and compares Nashik, Pune, and Mumbai.
3. Pune is recommended because it provides stronger net realization after freight and spoilage estimates.
4. Ramesh accepts the job in a compatible 3-ton vehicle.
5. At pickup, Ramesh scans the QR and records the load.
6. A GPS simulator moves the vehicle toward Pune for every authorized viewer.
7. A simulated traffic incident makes the ETA risky.
8. The Operator approves an alternate route and Ramesh receives the update.
9. The Buyer scans the QR, records accepted quantity, and completes the shipment.

Seed data belongs in `supabase/seed.sql` and an API demo module. Mock buyer demand and fallback price data must visibly say **sample data**.

## Definition of done for the first milestone

- A farmer can create a batch and receive a working QR passport.
- At least three destinations are compared with transparent price, freight, ETA, and spoilage calculations.
- A transporter accepts, picks up, tracks, and delivers an assigned shipment.
- The Farmer, Buyer, and Operator see authorized live status updates and a consistent timeline.
- A simulated delay produces a recovery recommendation that an Operator can approve.
- The main journeys have reliable seeded fallbacks for market, route, GPS, and buyer-demand demonstrations.

## Decisions remaining

- Final logo and official brand name.
- First languages for the demo beyond English.
- First showpiece route and commodity. Proposed default: Nashik tomatoes to Pune.
- Whether the buyer-demand placeholder is editable during the demo.
- Android distribution method: direct APK or Play Console internal test.
