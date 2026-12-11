# Revival notes: erp-mobile

## 2026-12-10: First version

- **Why a separate app.** The ERP API had mobile endpoints for salesmen, warehouse staff and customers, but no app used them. Instead of deleting them, this repo is one small app with three roles that share a login screen.
- **Stack.** Vue 3 and Vite, built as a PWA (an installable web app) with a hand-written manifest and service worker. No UI library: the Laras brand tokens from the web frontend's DESIGN.md are plain CSS in `src/styles.css`. Hosted as static assets on Cloudflare Workers.
- **Build on Windows.** Smart App Control blocks Vite's native binaries on the dev machine, so builds and the dev server run in `node:24-alpine` in Docker.
- **API fixes this needed** are in erp-api (see its notes for 2026-12-10): wrong login type for warehouse staff, stock math, promo filters, ownership checks, the missing customer order code format, and seed data.
- **Browser check, 375px wide, on localhost.** Salesman: check-in without GPS, order with the 5% promo, collecting an overdue invoice, finishing the visit; the route then shows it done. Warehouse: loading a delivery plan with a signature. Customer: catalogue, cart with the promo, order sent, invoices, promos.
- **Problems found in that check and fixed.** Screens with long text spilled past the screen edge, because CSS grid columns grew to fit their content; every grid now uses `minmax(0, 1fr)`. The delivery screen showed "planned 0" because it read the free-goods quantity; it now shows ordered plus free goods. The customer home showed a negative credit in red for customers with limit 0, which the ERP treats as no limit; it now says "Tanpa limit".
- **Guesses, not checked against the ERP team.** Customers order in the selling unit only, in IDR, and invoice-level promotions are not shown.
- **Not built yet.** Attendance detail, grouped sales history, promo budgets.

## 2026-12-10: Live

- URL: https://erp-mobile.verano.workers.dev (Cloudflare Workers Builds, connected to this repo; every push to `main` deploys).
- The build settings live in `.env.production` (API URL, demo password, banner). None of them is secret, and the Workers create page had no field for build variables.
- The live API allows this origin: `Cors__AllowedOrigins` on the Container App now lists both the web frontend and this app (revision 0000023).
- Checked live: all three demo logins, and every GET endpoint the app calls answers 200 or 204 for its role. After a manual demo reset (the first run of its new restart step on Azure, which passed), the live data has today's route, a purchase order, delivery plan and transfer for the warehouse, the payment methods, and the 5% promotion.

## 2026-12-11: Own API service

- The app now calls erp-api's separate phone-app service, `ERP.Mobile.API` (https://erp-demo-mobile-api.orangesand-7b56e3f0.southeastasia.azurecontainerapps.io; port 8081 locally). It shares the ERP's databases, so nothing about the data changed. Its CORS allows only this app's origin.
