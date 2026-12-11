# Brief: make the greytHR-parity screens functional

Repo: /Users/mac/Documents/niru/khaikho/India_Payroll/convex-template5-main (admin pages: apps/app/src/app/[locale]/(admin)/admin/, backend: packages/backend/convex/).

## Rules
- Never process payroll (no payroll run/lock/release/publish while testing). Never click anything on greytHR (you don't need greytHR for this task).
- Never use the user's real name/email. No commits. Never type passwords/credentials.
- Do NOT edit packages/backend/convex/schema.ts or parity.ts (owned by the lead). Do NOT run `convex dev`/`convex deploy`/`convex codegen` — the lead deploys. The backend is not deployed yet, so new functions can't be exercised live; verify by tsc + reading code. Pages that only use already-deployed functions can be checked on http://localhost:3000.
- Keep code lean (CLAUDE.md: simplicity first). No fake/sample data.

## Generic storage (already written: packages/backend/convex/parity.ts, admin-only, workspace-scoped)
- `api.parity.getConfig({ workspaceId, key })` → stored value or null
- `api.parity.setConfig({ workspaceId, key, value })` — any JSON value (option forms, mappings, orderings)
- `api.parity.listRecords({ workspaceId, kind, employeeId? })` → rows `{ _id, kind, employeeId?, data, updatedAt }`
- `api.parity.saveRecord({ workspaceId, id?, kind, employeeId?, data })` → id (insert when no id, else update)
- `api.parity.deleteRecord({ workspaceId, id })`
Use key/kind names like `"settings.general.password-options"` / `"payroll.stop-salary"` (prefix = route). Form pages: load with getConfig (fall back to the current defaults), Save → setConfig, toast "Saved". List pages: listRecords + saveRecord/deleteRecord with confirm on delete. Replace any "kept for this session only" notes and disabled Save buttons that this makes possible.

## When generic storage isn't enough
If a screen needs real logic (e.g. compute something from existing tables, or an action that must change existing tables), add functions in a NEW backend file you own (name given in your task), using `resolveAuthorizedWorkspace(ctx, userId, workspaceId, ["admin"])` from ./orgs like parity.ts does. Store new data in parityRecords/parityConfig rather than new tables. Then add your module to packages/backend/convex/_generated/api.d.ts by hand exactly like the `parity` lines (import line + `name: typeof name;` line) so the frontend typechecks (the lead will regenerate it on deploy).

## Keep disabled (do not implement)
Anything that sends email/SMS, moves money, calls external services (bank, PAN/Aadhaar verification, NSDL/TRACES), resets passwords, or runs/locks/publishes payroll. Leave those buttons disabled with their tooltip.

## Finish
biome lint your files (`./node_modules/.bin/biome lint <files>` from the repo root) and `cd apps/app && ../../node_modules/.bin/tsc --noEmit -p . 2>&1 | grep -v packages/backend`. Report briefly: per screen what is now functional, what new backend functions you added.
