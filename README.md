# Laras Lapangan

The mobile app of the Laras ERP: one installable web app (PWA) for three kinds of user.

- **Penjual (salesman):** daily route, customer visits with GPS check-in, orders with promotions, invoice collection, new customers, costs with receipt photos, stock requests, attendance, sales history and net revenue.
- **Gudang (warehouse):** receiving against purchase orders and returns, loading for delivery plans, stock transfers in and out, each signed on screen, with logs.
- **Pelanggan (customer):** credit limit, invoices, product catalogue, self-ordering with promotions, order history, promotions and delivery schedule.

It talks to the mobile endpoints of [erp-api](https://github.com/summerino/erp-api) and wears the same brand as [erp-frontend](https://github.com/summerino/erp-frontend).

## Stack

Vue 3, Vue Router and Vite. No UI framework: the Laras tokens (square, ruled, one green) are plain CSS in `src/styles.css`. A small service worker caches the app shell; API calls always go to the network.

## Run locally

```bash
cp .env.example .env        # point VITE_API_BASE_URL at the API
npm install
npm run dev                 # http://localhost:5173
npm run build               # dist/
```

The API must allow the app's origin (`Cors__AllowedOrigins`).

## Demo

Sign in with a demo account (password `demo1234`), choosing the matching role:

| Role | Username |
|---|---|
| Penjual | `penjual@erp.dev` |
| Gudang | `gudang@erp.dev` |
| Pelanggan | `pelanggan@erp.dev` |

The demo data resets every day.

## Deploy

Cloudflare Workers static assets (`wrangler.jsonc`): build command `npm run build`, output `dist`. Set `VITE_API_BASE_URL`, and for the public demo `VITE_DEMO_PASSWORD` and `VITE_DEMO_BANNER`, as build variables.

## Layout

```
src/
  api.js, session.js, router.js   API client, login session, routes and role guard
  styles.css                      Laras tokens and components
  components/                     brand mark, top bar, bottom nav, sheet, stepper
  views/Login.vue, Account.vue    shared screens
  views/sales/  warehouse/  customer/   one folder per role
```
