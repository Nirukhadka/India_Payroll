# Bug Fix: Logout Redirect 404 — IndiaPay

## 1. Root Cause
- `performLogout` in `apps/app/src/lib/logout.ts` defaulted `redirectTo` to `"/"`, and `handleLogout` in `apps/app/src/app/[locale]/(admin)/admin/admin-topbar.tsx` explicitly passed `redirectTo: "/"`.

## 2. Files Changed
- `apps/app/src/lib/logout.ts`: Updated default `redirectTo` from `"/"` to `"/login"`.
- `apps/app/src/app/[locale]/(admin)/admin/admin-topbar.tsx`: Updated `handleLogout` `redirectTo` from `"/"` to `"/login"`.
- `apps/app/src/components/sign-out.tsx`: Updated `redirectTo` from `"/"` to `"/login"`.
- `apps/app/src/app/[locale]/(dashboard)/_components/topbar.tsx`: Updated `redirectTo` from `"/"` to `"/login"`.
- `apps/app/src/app/[locale]/(dashboard)/_components/sidebar.tsx`: Updated `redirectTo` from `"/"` to `"/login"`.
- `apps/app/src/app/[locale]/(dashboard)/settings/page.tsx`: Updated `redirectTo` from `"/"` to `"/login"`.

## 3. Redirect Behavior Before & After
- **Before**: `performLogout({ signOut, timeoutMs: 3500, redirectTo: "/" })` navigated via `window.location.replace("/")`.
- **After**: `performLogout({ signOut, timeoutMs: 3500, redirectTo: "/login" })` clears client session storage (`cleanClientSessionStorage()`) and navigates via `window.location.replace("/login")`.

## 4. Test & Build Results
- `bun test apps/app/src/lib/logout.test.ts`: **PASS** (`6 pass`, `0 fail`, `35 expect() calls`).
- `apps/app` `bun run typecheck`: **PASS** (`tsc --noEmit` exit `0`).
- `apps/app` `bun run build`: **PASS** (`639/639` static pages, exit `0`).
- **CDP Browser Verification (`127.0.0.1:9222`)**:
  - `/login` renders (`TITLE: Login`, no locale prefix required) — **PASS** (`docs/bug-fixes/logout_redirect_verified.png`).
  - Direct navigation to `/admin/employee/admin-ops/add-employee` while unauthenticated redirects to `http://localhost:3000/login` — **PASS**.
  - Clicking live Logout button from an authenticated session: **NOT VERIFIED** (CDP session was unauthenticated on `/login`).
