# IndiaPay — Enterprise Indian Payroll & HRMS Monorepo

IndiaPay is a full-stack Indian Payroll, Compliance, and HRMS platform built with **Next.js**, **Convex**, **Turborepo**, and **Bun**.

## Architecture

| Workspace | Purpose | Default Port |
|---|---|---|
| `apps/app` | Main authenticated IndiaPay HRMS & Payroll application (Admin + Employee portals) | `3000` |
| `apps/web` | Public marketing website | `3001` |
| `packages/backend` | Centralized Convex backend (schema, auth, payroll engine, RBAC, audit logs) | — |
| `packages/ui` | Shared UI component library | — |

---

## Prerequisites

- **Bun** `>= 1.1.26` (`bun --version`)
- **Node.js** `>= 20.x` (for Next.js / Convex CLI tooling)
- **Git**
- A **Convex** account (for your own isolated development deployment — never connect local dev to production)

---

## 1. Clone & Install

```bash
git clone https://github.com/Nirukhadka/India_Payroll.git
cd India_Payroll/convex-template5-main
bun install --frozen-lockfile
```

---

## 2. Environment Configuration

Copy the example environment files and fill in your own development values:

1. **Root / Reference:** See `.env.example` and `packages/backend/.env.example`.
2. **Main App (`apps/app/.env.local`):**
   ```env
   NEXT_PUBLIC_CONVEX_URL=https://your-dev-deployment.convex.cloud
   NEXT_PUBLIC_CONVEX_SITE_URL=https://your-dev-deployment.convex.site
   ```
3. **Marketing Site (`apps/web/.env.local`):**
   ```env
   NEXT_PUBLIC_CONVEX_URL=https://your-dev-deployment.convex.cloud
   ```

---

## 3. Convex Backend Setup

Initialize your own personal Convex development deployment from `packages/backend`:

```bash
cd packages/backend
npx convex dev
```

Set the required Convex environment variables on your dev deployment:

```bash
npx convex env set CONVEX_SITE_URL https://your-dev-deployment.convex.site
npx convex env set SITE_URL http://localhost:3000
npx convex env set AUTH_GOOGLE_ID your-google-oauth-client-id
npx convex env set AUTH_GOOGLE_SECRET your-google-oauth-client-secret
npx convex env set POLAR_ORGANIZATION_TOKEN your-polar-org-token
npx convex env set POLAR_WEBHOOK_SECRET your-polar-webhook-secret
```

Optional integrations:
- `LOOPS_FORM_ID` (newsletter subscription form)
- `RESEND_API_KEY` & `RESEND_SENDER_EMAIL_AUTH` (transactional/OTP email)

---

## 4. Demo Data & Test Accounts

Provision idempotent demo/development accounts and workspace data:

```bash
bun run dev:provision
```

---

## 5. Development, Build & Test Commands

Run from `convex-template5-main/`:

```bash
# Start all apps in development mode
bun run dev

# Start individual apps
bun run dev:app    # http://localhost:3000 (HRMS & Payroll)
bun run dev:web    # http://localhost:3001 (Marketing site)

# Typecheck & Lint
bun run typecheck
bun run lint

# Build all workspaces
bun run build
```

### Security Regression Suite

Run from `packages/backend/`:

```bash
bun test convex/h03StorageOwnershipExtension.test.ts convex/newsletterSecurity.test.ts convex/a04OffboardingAccessSecurity.test.ts convex/a05AccountDeletionSecurity.test.ts convex/a06LastActiveAdminSecurity.test.ts convex/a03PayrollLedgerSecurity.test.ts convex/a01A02Security.test.ts convex/m03M07Security.test.ts convex/m04M06Security.test.ts convex/m01M02Security.test.ts convex/batch3Security.test.ts convex/batch2Security.test.ts convex/h01H03Remediation.test.ts convex/security.test.ts convex/p0SecurityRemediation.test.ts
```

---

## Troubleshooting

- **Missing `NEXT_PUBLIC_CONVEX_URL`:** Ensure `apps/app/.env.local` and `apps/web/.env.local` point to your own `npx convex dev` deployment URL.
- **Auth redirect mismatch:** Ensure `SITE_URL` in Convex env matches `http://localhost:3000` and `CONVEX_SITE_URL` matches your `.convex.site` URL.
- **Port conflicts:** `apps/app` uses `3000` and `apps/web` uses `3001`.
