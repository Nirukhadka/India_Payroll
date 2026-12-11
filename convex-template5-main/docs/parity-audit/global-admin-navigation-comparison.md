# Global Admin Navigation Comparison — GreytHR vs IndiaPay

**Date:** 2026-12-07

## 1. Phase 1 — GreytHR Reference Inspection (Strict Read-Only)
- **Status:** **BLOCKED**
  - Browser subagent: `RESOURCE_EXHAUSTED (code 429)`.
  - Alternative local inspection: `playwright`, `chromium`, `google-chrome` not installed in WSL, and Chrome DevTools Protocol (`http://127.0.0.1:9222/json/version`) is not running (`NO_CDP_9222`).

## 2. Phase 2 — IndiaPay Shared Navigation Audit
- **Files Inspected:**
  - `apps/app/src/app/[locale]/(admin)/admin/admin-topbar.tsx`
  - `apps/app/src/app/[locale]/(admin)/admin/payroll/payroll-header.tsx`
- **Findings:**
  - `admin-topbar.tsx` renders the `h-[58px]` global header, 9-dot app launcher, brand area, `{children}` module navigation, search/settings/profile controls, and logout trigger.
  - `payroll-header.tsx` renders the 8 Payroll dropdowns (`Information`, `Payroll Inputs`, `Process`, `Verify`, `Payout`, `Published Info`, `Admin`, `Setup`) and the Level 2 context bar (Breadcrumbs, Payroll Month selector, Employee filter, Recent History).
  - **Dropdown Clipping Fix:** `overflow-x-auto` was replaced with `flex-wrap` in `payroll-header.tsx` and `overflow-hidden` was removed from `admin-topbar.tsx` line 229.
- **Live Browser Verification:** **BLOCKED** (browser subagent quota exhausted; awaiting live DOM/click verification).

## 3. Classification Summary
| Area | Status | Notes |
|---|---|---|
| GreytHR Global Navigation REA Inspection (1440×900) | **BLOCKED** | Browser subagent quota exhausted (429). |
| IndiaPay `admin-topbar.tsx` & `payroll-header.tsx` Code Audit | **PASS** | Clipping ancestors removed; 8 dropdowns, breadcrumbs, month/employee filters present. |
| IndiaPay Live Browser Dropdown & Responsive Verification | **BLOCKED** | Browser subagent quota exhausted (429). |
