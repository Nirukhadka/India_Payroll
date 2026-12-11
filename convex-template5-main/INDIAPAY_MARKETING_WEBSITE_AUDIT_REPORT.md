# IndiaPay Public Marketing Website (`apps/web`) — Audit & Remediation Report

**Target:** `apps/web` (`http://localhost:3001`)  
**Date:** 2026-12-01  
**Final Assessment:** **PARTIALLY COMPLETE** (UI contrast & SEO metadata fixed; `POST /api/leads` awaiting Convex deployment of `marketingLeads:submitLead` to `dev:cheerful-herring-749`)

---

## Executive Summary

All 8 public routes in `apps/web` render cleanly with HTTP 200, responsive desktop (`1280x800`) and mobile (`375x812`) layouts, and interactive UI components.

---

## Root Causes & Remediation

1. **Lead Submission HTTP 500 (`POST /api/leads`):**
   - **Root Cause:** Direct test against `https://cheerful-herring-749.convex.cloud/api/mutation` confirmed: `Could not find public function for 'marketingLeads:submitLead'`. The local `packages/backend/convex/marketingLeads.ts` mutation has not yet been deployed to `dev:cheerful-herring-749`.
   - **Remediation:** Added server-side error logging in `apps/web/src/app/api/leads/route.ts` while preserving duplicate protection, IP/email rate limiting, and validation. Convex deployment was **not** executed per the "Do not deploy" restriction.
2. **Light-Mode Input Contrast:**
   - **Root Cause:** `<input>`, `<textarea>`, and `<select>` elements in `apps/web/src/app/contact/page.tsx` and `apps/web/src/app/talk-to-us/page.tsx` had hardcoded `text-white` and `bg-[#0A1020]` classes.
   - **Remediation:** Updated to `text-slate-900 dark:text-white` and `bg-slate-50 dark:bg-[#0A1020]` for readable contrast in both light and dark modes.
3. **Missing SEO Metadata (`/contact`, `/talk-to-us`):**
   - **Root Cause:** Both `page.tsx` files are `"use client"` components, so they inherited the root layout's default `<title>` and `<meta name="description">`.
   - **Remediation:** Added `apps/web/src/app/contact/layout.tsx` and `apps/web/src/app/talk-to-us/layout.tsx` exporting unique `metadata` (`title` and `description`) for each route.

---

## Files Modified

- `apps/web/src/app/contact/page.tsx`
- `apps/web/src/app/talk-to-us/page.tsx`
- `apps/web/src/app/contact/layout.tsx` (new)
- `apps/web/src/app/talk-to-us/layout.tsx` (new)
- `apps/web/src/app/api/leads/route.ts`

---

## Remaining Issues

- **Convex Deployment Required:** `marketingLeads:submitLead` must be deployed to `dev:cheerful-herring-749` (with your approval) before `POST /api/leads` can persist leads in Convex.
- **CSP Console Violation:** Inline/external script blocked by `script-src 'self' 'unsafe-inline' 'unsafe-eval'`.
