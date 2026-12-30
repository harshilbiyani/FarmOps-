# Agribridge API

The Fastify API is the only writer for operational Agribridge data. It validates a Supabase access token, loads the caller's Agribridge role, and uses the server-only Supabase service-role key to perform the permitted workflow action.

## Configuration

Copy `.env.example` to `.env` and set the production values:

```bash
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<server-only-secret>
PUBLIC_APP_URL=https://<web-app-origin>
PORT=3000
```

Never place `SUPABASE_SERVICE_ROLE_KEY` in the web or Android client. Clients send the signed-in user's Supabase access token as `Authorization: Bearer <token>`.

## Run and validate

```bash
npm ci
npm run typecheck
npm run dev
```

`GET /health` is public. The remaining workflow endpoints require a valid bearer token and role.

## Workflow endpoints

| Actor | Endpoint | Purpose |
| --- | --- | --- |
| Farmer | `POST /v1/batches` | Create a harvest batch; farmer ownership is derived from the session. |
| Farmer | `POST /v1/shipments` | Book a shipment for an owned harvest batch. |
| Operator | `POST /v1/shipments/:id/vehicle-offers` | Offer an available vehicle for a shipment. |
| Transporter | `POST /v1/vehicle-offers/:id/accept` | Accept an assigned vehicle offer. |
| Transporter | `POST /v1/shipments/:id/events` | Record pickup, arrival, or delay. |
| Transporter | `POST /v1/telemetry/location` | Send GPS only for the transporter's assigned in-transit shipment. |
| Buyer | `POST /v1/shipments/:id/delivery-confirmations` | Confirm the delivery. |
| Operator | `POST /v1/shipments/:id/recovery-decisions` | Resolve a reported delay. |
| Any shipment participant | `GET /v1/shipments/:id` | Read the role-authorized shipment timeline. |
| Public | `GET /public/passports/:token` | View a deliberately limited produce passport by QR token. |

Market-price routes remain read-only placeholders until a live mandi-price data source is connected.
