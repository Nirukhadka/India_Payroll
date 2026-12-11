# IndiaPay `apps/web` — Astro Migration Audit Report (Phase A)

## 1. Current Framework & Version
- **Package:** `@v1/web` (`apps/web/package.json`)
- **Current Framework:** Next.js `^14.2.35` with React `^18.3.1` and TypeScript `^5.5.4`
- **Dev Port:** `3001` (`next dev -p 3001`)
- **Build/Deploy:** `.next`, `next.config.mjs`, `vercel.json`, `wrangler.jsonc`

## 2. Existing Marketing Routes (`apps/web/src/app/`)
- `/` (`page.tsx`) — Home page
- `/about` (`about/page.tsx`) — About IndiaPay
- `/features` (`features/page.tsx`) — Product & HRMS features
- `/platform` (`platform/page.tsx`) — Platform overview
- `/solutions` (`solutions/page.tsx`) — Solutions
- `/pricing` (`pricing/page.tsx`) — Pricing
- `/contact` (`contact/page.tsx`, `contact/layout.tsx`) — Contact
- `/talk-to-us` (`talk-to-us/page.tsx`, `talk-to-us/layout.tsx`) — Request a demo (with Cal.com embed)
- `/api/leads` (`api/leads/route.ts`, `route.test.ts`) — Lead/demo submission endpoint
- SEO / Meta: `robots.ts`, `sitemap.ts`, `opengraph-image.png`, `twitter-image.png`, `not-found.tsx`

## 3. Dependencies Used by `apps/web`
- **Workspace:** `@v1/ui`, `@v1/analytics`
- **UI & Icons:** `lucide-react`, `geist`, `DepartureMono-Regular.woff2`
- **Interactive / Embeds:** `@calcom/embed-react`, `usehooks-ts`
- **Backend / Auth:** `convex`, `@convex-dev/auth`, `@convex-dev/polar`

## 4. Component Reusability Assessment
- **Reusable as React Islands (`@astrojs/react`):**
  - `cal-embed.tsx`, `interactive-faq-grid.tsx`, `subscribe-form.tsx`, `theme-toggle.tsx`, `ai-showcase.tsx`, `animated-text.tsx`
- **Convertible to Static `.astro` Components (zero client JS):**
  - `header.tsx`, `footer.tsx`, `top-announcement-bar.tsx`, `hero-dashboard-preview.tsx`, `hero-feature-bento.tsx`, `feature-modules.tsx`, `how-it-works.tsx`, `metrics-strip.tsx`, `problem-solution.tsx`, `security-compliance.tsx`, `trust-strip.tsx`, `cta-section.tsx`, `editorial-asymmetric-grid.tsx`, `footer-trust-bento.tsx`
- **Astro-Native Replacements:**
  - `layout.tsx` -> `src/layouts/BaseLayout.astro` (with SEO `<meta>`, OpenGraph, Twitter, fonts)
  - `robots.ts` / `sitemap.ts` -> `@astrojs/sitemap` + `public/robots.txt`
  - `next/link` & `next/image` -> native `<a>` and Astro `<Image />` / `<img>`
  - `api/leads/route.ts` -> Astro API endpoint (`src/pages/api/leads.ts`) or Convex HTTP action

## 5. Monorepo & Deployment Risks
- `apps/app` (Next.js) must remain completely untouched on port `3000`.
- `turbo.json` `build` outputs currently include `.next/**`; adding `dist/**` for Astro ensures Turborepo caches `apps/web` builds properly.
- `NEXT_PUBLIC_APP_URL` / `PUBLIC_APP_URL` should be used for Login/Dashboard redirects to `http://localhost:3000` (dev) or production app URL.
