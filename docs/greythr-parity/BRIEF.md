# Brief: build greytHR HR-portal parity screens in IndiaPay

## Hard rules (non-negotiable)
1. greytHR (https://victorchasex.greythr.com) is the user's LIVE company account. It is READ-ONLY for you:
   navigate, read, screenshot, open menus/tabs/dropdowns only. NEVER click Process, Run, Lock, Unlock, Release,
   Hold, Save, Submit, Update, Approve, Delete, Import, Upload, Generate, Send, Email, Publish, Add, Create,
   Revise, Regenerate, Cleanup, Recalculate, Carry Forward, Run Update, or anything that changes data.
   NEVER process payroll anywhere (greytHR or local). If unsure whether a click changes data, don't click.
2. Browser: use Claude in Chrome. Load tools with ONE ToolSearch:
   "select:mcp__claude-in-chrome__tabs_context_mcp,mcp__claude-in-chrome__tabs_create_mcp,mcp__claude-in-chrome__tabs_close_mcp,mcp__claude-in-chrome__navigate,mcp__claude-in-chrome__computer,mcp__claude-in-chrome__javascript_tool,mcp__claude-in-chrome__get_page_text,mcp__claude-in-chrome__browser_batch,mcp__claude-in-chrome__select_browser"
   If a tool says several browsers are connected and none selected, call list_connected_browsers and select_browser
   deviceId f234c9f2-010e-48b4-8c12-af7dd1b22fd9 (macOS, this Mac). NEVER the Linux browser 51acd858-... or any other laptop.
   Call tabs_context_mcp, then create your OWN new tab with tabs_create_mcp; do not touch other tabs; close your tab when done.
   Other agents use the same browser in parallel, so never navigate tabs you didn't create.
3. Never type passwords or log in/out anywhere. Both greytHR (HR admin) and localhost:3000 (admin) are already logged in.
4. Do not commit. Do not run `convex dev`/`convex deploy` or edit packages/backend (the Convex deployment is shared).
   Use ONLY existing Convex queries/mutations (see packages/backend/convex/*.ts and `api.*`). Where no backend exists for a
   screen, build the UI exactly like greytHR with its real empty state ("No records to view", "Start searching to see
   specific employee details here", etc.) and local component state only — no fake/hard-coded sample data.
5. Never use the user's real name/email anywhere.
6. The `graphify` tool in CLAUDE.md is NOT installed; read files directly. Keep code lean (AGENTS.md: simplicity first).
7. Do not edit files outside your assignment. Shared header/nav files are owned by exactly one agent (listed per agent).

## How to capture a greytHR screen (read-only)
For each assigned greytHR URL: navigate in your tab, wait ~4s, take a screenshot (scale 0.5), and run this extractor via
javascript_tool (it only reads the DOM):
  (contents of docs/greythr-parity/extract.js — read that file and pass its text)
Note title, help strip text, filters, tabs, buttons, table columns, form fields, empty-state text and illustration placement.
Some screens show a search-employee pattern: "Start searching to see specific employee details here" + Employee Type select
("Current Employees") + "Search by Emp No/ Name" box + illustration on the right. Reproduce these faithfully.

## Local app conventions
- App: /Users/mac/Documents/niru/khaikho/India_Payroll/convex-template5-main/apps/app ; admin pages in
  `src/app/[locale]/(admin)/admin/` (quote paths in shell). Dev server already running at http://localhost:3000 (don't start another).
- Each app has a header component rendered at the top of each page, e.g. `payroll/payroll-header.tsx` (`<PayrollHeader currentTab="payout" currentSubTitle="Bank Transfer" />`),
  `employee/employee-header.tsx`, `system-settings/system-settings-header.tsx`. Look at a sibling page and copy its structure
  (header + breadcrumb "Home > <App> > <Screen>" + blue help strip with "Hide Help" + content).
- Workspace: `const { current, workspaces } = useWorkspace(); const ws = current ?? workspaces[0]?._id;` (from "@/lib/useWorkspace").
- Payroll month: derive from `new Date()`, never hard-code a month like "Nov'26".
- Styling: Tailwind, greytHR look — #F5F6F8 page bg, white cards with thin #E4E7EC border and 4px radius, 12–13px text,
  primary blue #3B5BDB buttons, teal table header bars where greytHR uses them.
- Verify every page you build on http://localhost:3000/<route> in your own tab (screenshot) and fix layout problems.
- Finish with: `./node_modules/.bin/biome lint <your files>` (from convex-template5-main) and
  `cd apps/app && ../../node_modules/.bin/tsc --noEmit -p . 2>&1 | grep -v packages/backend` — fix errors in your files.

## Report back (short)
Per screen: route, status (built / reused existing / UI-only because no backend), and anything you could not match.
