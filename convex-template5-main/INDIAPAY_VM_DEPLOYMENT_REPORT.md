# IndiaPay — Ubuntu VM Staging Deployment Report

**Date:** 2026-12-02  
**VM Host:** `192.168.0.140` (`Ubuntu 24.04.5 LTS`, 6 vCPUs, 7.8 GiB RAM, 40 GB free disk)  
**Deployment Directory:** `~/indiapay-staging` (existing `~/indiapay` and `~/apps` preserved)  
**Convex Staging Deployment:** `dev:cheerful-herring-749`  

---

## 1. Environment & Dependency Setup
- Installed dependencies in `~/indiapay-staging` using `~/.bun/bin/bun install` (`1,066` packages).
- Configured `~/indiapay-staging/apps/app/.env.local` (`chmod 600`) pointing to `https://cheerful-herring-749.convex.cloud` and `https://cheerful-herring-749.convex.site`.

## 2. Build & Test Results on VM
- **Backend TypeScript (`tsc -p convex/tsconfig.json --noEmit`):** **PASS** (0 errors)
- **Backend Test Suite (`bun test`):** **PASS** (exit code 0)
- **`apps/app` TypeScript (`bun run typecheck`):** **PASS** (0 errors)
- **`apps/app` Production Build (`next build`):** **PASS** (`504/504` static pages)

## 3. Process Manager & Network Status
- **Systemd User Service:** `~/.config/systemd/user/indiapay-staging.service` (`enabled`, `active`, `Restart=always`).
- **Binding:** `127.0.0.1:3000` (localhost only; port 3000 not exposed publicly).
- **Nginx (Port 80):** Untouched (`nginx/1.24.0` running).
- **Local Verification on VM:**
  - `GET http://127.0.0.1:3000/` -> **HTTP 200** (`HOME=200`)
  - `GET http://127.0.0.1:3000/en/login` -> **HTTP 200** (`LOGIN=200`)

## 4. Next Steps (Awaiting Your Approval)
1. Inspect existing `/etc/nginx/sites-enabled/*` configuration on `192.168.0.140` and propose the reverse-proxy / Cloudflare Tunnel configuration.
2. Run full interactive browser verification against the VM once Nginx/tunnel routing is approved.
