# GateTix frontend

GateTix is a React + JavaScript single-page application built with Vite. It connects to the separate FastAPI backend; it does not contain the backend, database, payment secrets, or email credentials.

## Requirements

- Node.js 22.12 or newer (the project is pinned to Node 22.16.0 in `.nvmrc`)
- npm
- The deployed or locally running GateTix FastAPI backend

Check your versions:

```bash
node --version
npm --version
```

## Local setup

From this folder:

```bash
npm ci
cp .env.example .env
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`. Then edit `.env` and set:

```dotenv
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

If your local backend uses another port, use that backend's actual `/api/v1` URL. Start the backend in its own terminal, then run:

```bash
npm run dev
```

Vite serves the frontend at `http://localhost:5173`.

## Production deployment — Cloudflare Pages

Recommended build settings:

| Setting | Value |
|---|---|
| Framework preset | Vite |
| Build command | `npm ci && npm run build` |
| Build output directory | `dist` |
| Node version | `22.16.0` |

Set these build environment variables in Cloudflare Pages:

| Variable | Value | Required |
|---|---|---|
| `VITE_API_BASE_URL` | `https://gate-tix.onrender.com/api/v1` | Yes |
| `VITE_SUPPORT_EMAIL` | A real support email address controlled by the GateTix team | No |

The production build intentionally refuses to use `localhost` as its API URL. This catches a common deployment mistake before a broken frontend is published. The `public/_redirects` file enables SPA deep links on Cloudflare Pages, and `public/_headers` adds baseline browser security headers.

If the frontend is in a separate Git repository, connect that repository to Cloudflare Pages with its root as the project root. If it is inside a monorepo, set the Cloudflare root directory to the frontend folder.

## Backend and security rules

- The frontend calls the FastAPI backend at `VITE_API_BASE_URL`. Confirm the backend is reachable at `/api/v1/health` and inspect `/docs` when checking API contracts.
- `VITE_` variables are public and are embedded in browser JavaScript. Never put Paystack secret keys, webhook secrets, Supabase connection strings, JWT signing secrets, Cloudinary API secrets, Brevo API keys, or SMTP passwords in this project or in a `VITE_` variable.
- Paystack checkout is initiated and verified by the backend. The frontend must not decide that a payment succeeded or issue tickets itself. Keep the backend in its supported test mode.
- Do not trust event prices, inventory, roles, order status, or ticket validity based on browser state; the backend is authoritative.
- The backend must allow the exact Cloudflare Pages origin in `CORS_ALLOWED_ORIGINS` and must support credentialed requests from that origin if refresh-cookie authentication is enabled.
- The API uses credentialed requests and an access-token header. Review the backend's refresh-cookie `SameSite`, `Secure`, and CORS settings when using the separate Cloudflare and Render domains.

## Validation

```bash
npm run lint
npm run build
```

A production build requires `VITE_API_BASE_URL` to be set to the deployed API URL.

## Implemented frontend areas

The current source includes event discovery and details, account registration/login and email/password flows, attendee dashboard and tickets, orders and checkout, saved events, notifications, waitlists, organiser applications and studio, admin pages, communities, crew, and promoter/agent pages. Availability of each feature still depends on the corresponding backend route, permissions, database state, and configured third-party services.

## Membership and AI integration

The review branch includes authenticated membership pages at `/premium` and `/ai-concierge`. Subscription plans, membership overview, payment history, AI credit balances, usage history, start/verify/cancel/renew actions, and the AI concierge are called through the shared API service. Paid checkout redirects to the backend-provided authorization URL and returns to `/premium/callback`, where the backend verifies the payment reference. The browser never treats a redirect as proof of payment.

The AI concierge UI is available, but the backend AI provider is disabled by default. It will remain unavailable until the backend is deliberately configured with a supported provider and key. Do not put AI provider keys or payment secrets in frontend variables. The current backend exposes the concierge endpoint; other AI planning/marketing/analytics schemas are not yet exposed as complete API workflows and are not presented as working UI features.

For development, use the backend's simulated payment mode or Paystack test mode only. No live payment keys are supported by the backend.

## Known backend-dependent limitations

The original Freebuff handoff notes identified these as unavailable or incomplete on the backend at that time: community posts/comments, public organiser profiles, event galleries, admin community/payment/crew moderation, organiser attendee CSV export, and a promoter directory for organiser tier assignment. The frontend must not present these as complete until matching backend endpoints and permissions exist and have been tested. Re-check the live backend `/docs` before enabling those workflows.

## Repository hygiene

Do not commit `.env`, `node_modules`, or `dist`. Commit the source, `package.json`, `package-lock.json`, public assets, and deployment configuration.
