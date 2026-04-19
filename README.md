# SafeGuard Platform — Interactive POC

A Next.js 14 proof-of-concept for a personal-safety + health platform with a
**consumer mobile app**, a **corporate multi-tenant dashboard**, and a
**physical alert-station** display — all driven by one shared real-time event bus.

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000 and follow the on-screen demo instructions.

## What to try

1. Open **Dashboard** and **Alert Station** in two new browser tabs from the landing page.
2. Come back to the landing page, open **Mobile app** in a third tab.
3. Tap the red **SOS** button — all three tabs update live.
4. On the dashboard, hit **Acknowledge**, then **Resolve**. The station display updates in real time.
5. Switch tenants in the dashboard sidebar (Acme / Helios / Northwind) — every tenant has isolated data, its own users, stations, branding colour, and billing.

## Routes

| Path | Purpose |
|------|---------|
| `/` | Landing + tenant picker |
| `/m/[tenant]` | Consumer mobile app |
| `/dashboard/[tenant]` | Corporate SaaS dashboard |
| `/station/[tenant]/[stationId]` | Physical alert station display |

## How multi-tenant isolation works (in this POC)

- Every dynamic route has a `[tenant]` segment in the URL.
- Tenants are defined in `lib/tenants.ts` — theming, stations, users, billing are all per-tenant.
- The client-side event bus (`lib/bus.ts`) scopes every subscription by `tenantId`,
  so Acme's incidents never reach Helios.
- In production, replace the bus with a tenant-scoped WebSocket / Redis Streams topic,
  and enforce tenant isolation at the database layer with Postgres **row-level security**.

## How the real-time bus works

- **`BroadcastChannel`** posts messages to all open tabs instantly.
- **`localStorage`** persists incidents so any newly opened tab can catch up.
- **`storage` events** fire automatically across tabs for cross-tab sync even
  without BroadcastChannel.

This is a faithful simulation of the production WebSocket / Kafka push flow.

## Tech stack

- Next.js 14 (App Router)
- React 18
- TypeScript
- Tailwind CSS
- No backend — event bus is fully client-side for the POC.

## Production target

- **Mobile:** React Native (this POC uses a phone frame in the browser)
- **Dashboard:** Next.js + WebSocket (same as POC, with server)
- **Stations:** MicroPython on ESP32-class devices over MQTT (same stack as our Agrinet project)
- **Backend:** NestJS / FastAPI
- **Data:** Postgres with RLS, Redis Streams + Redis Geo, Kafka, Stripe for billing
