# ReSell Hub — Client

ReSell Hub is a second-hand marketplace that helps people find affordable items and keeps usable goods out of the waste stream. This repo contains the Next.js storefront, dashboards, and Better Auth setup.

**Live site:** [re-sell-client.vercel.app](https://re-sell-client.vercel.app/) · **Backend repo:** [re-sell-server](https://github.com/Mahathir-Mohammod/re-sell-server)

## Key features

- **Storefront:** Browse and search listings by name or category, filter by price or condition, sort by price, and page through results.
- **Accounts:** Sign up and sign in with email/password or Google. Buyer, seller, and admin dashboards enforce role permissions.
- **Buyers:** Save a wishlist, check out with Stripe in test mode, track orders, and view payment history.
- **Sellers:** Add and edit listings with photos, manage stock and incoming orders, and view sales charts.
- **Admins:** Manage users, moderate listings, review reports and disputes, and monitor orders and payments.

## Extra features

- Compare up to three listings by price, condition, category, and seller rating.
- Revisit recently viewed items and switch between light and dark themes. Your viewing history and theme choice persist in the browser.
- Browse public seller profiles with listings and ratings. Verified seller badges appear on product cards, product details, and seller profiles.
- Report a listing for admin review.
- Use the resale price guide to compare current asking prices, not completed sales.

## Folder structure

```text
re-sell-client/
├── public/              # Images, fonts, and other static files
├── scripts/             # Tests and browser checks
└── src/
    ├── app/             # Next.js pages, layouts, and routes
    │   ├── (auth)/      # Login and registration
    │   ├── (public)/    # Products, categories, and other public pages
    │   ├── api/auth/    # Better Auth endpoints
    │   ├── cart/        # Shopping cart
    │   ├── checkout/    # Stripe checkout
    │   ├── dashboard/   # Buyer, seller, and admin pages
    │   ├── payment/     # Payment success page
    │   └── page.js      # Homepage
    ├── components/      # Shared UI and feature components
    ├── hooks/           # React hooks
    ├── lib/             # API clients, auth setup, and helpers
    └── providers/       # Auth, cart, theme, and data fetching
```

## Run locally

Use Node.js 22 or newer. Copy `.env.local.example` to `.env.local` and set `MONGODB_URI`, `BETTER_AUTH_SECRET`, and the app/API URLs. Start the [backend](https://github.com/Mahathir-Mohammod/re-sell-server#run-locally) with the same MongoDB database. Set the Google OAuth and Stripe test keys from the env template to try those flows.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000).

## NPM packages

- `next`, `react`, `react-dom`, `tailwindcss`, `@tailwindcss/turbopack` — app and styling
- `better-auth`, `mongodb`, `axios`, `@tanstack/react-query` — sign-in, database, and API requests
- `react-hook-form`, `@hookform/resolvers`, `zod` — forms and validation
- `@stripe/stripe-js`, `@stripe/react-stripe-js` — Stripe checkout
- `motion`, `recharts`, `lucide-react`, `next-themes`, `sonner` — animation, charts, icons, themes, and notifications
- `eslint`, `eslint-config-next`, `puppeteer-core` — linting and browser checks
