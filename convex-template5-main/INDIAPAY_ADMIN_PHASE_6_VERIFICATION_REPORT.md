# IndiaPay Admin — Phase 6: Employee Separation & Offboarding Clearance Kanban Verification Report

**Milestone:** Phase 6 — Offboarding Clearance Kanban  
**Date:** 2026-11-26  
**Environment:** Local Development (`http://localhost:3000` | Convex Cloud `basic-bobcat-92.convex.cloud`)  
**Baseline Reference:** greytHR Admin & ESS Authorized REA Inspection  
**Framework:** Next.js 14.2.7 (App Router), TypeScript, Convex Backend, Tailwind CSS

---

## 1. Executive Summary

Phase 6 of the IndiaPay Admin HRMS roadmap delivers a complete, production-grade **Offboarding & Departmental Clearance Kanban** console. The implementation integrates seamlessly with the existing Employee Separation module (`/admin/employee/information/separation`) and preserves the existing six-step Full & Final (F&F) Settlement Wizard (`/admin/payroll/final-settlement`) without modifying any financial calculation or settlement logic.

All 13 acceptance criteria have been verified with automated backend tests, TypeScript type checks, Biome linter validation, Next.js production build compilation, and live browser verification across Desktop (1440×900) and Mobile (390×844) viewports.

---

## 2. Files Created & Modified

### Files Created:
1. `packages/backend/convex/offboarding.ts`: Backend module managing offboarding initiation, Kanban queries, stage transitions, departmental checklist updates, exit finalization, and audit logging.
2. `packages/backend/convex/adminOffboardingPhase6.test.ts`: Automated test suite verifying RBAC, stage transition rules, checklist blocking conditions, and audit history.
3. `apps/app/src/app/[locale]/(admin)/admin/employee/admin-ops/offboarding/page.tsx`: Production-grade 3-column Kanban board with KPI ribbon, filters, initiation modal, and slide-over detail drawer.
4. `apps/app/src/app/[locale]/(admin)/admin/employee/admin-ops/exit-monitor/page.tsx`: Route alias pointing to the offboarding Kanban page per specification.
5. `INDIAPAY_ADMIN_PHASE_6_VERIFICATION_REPORT.md`: This comprehensive verification deliverable.

### Files Modified:
1. `packages/backend/convex/schema.ts`: Added table `offboardingClearances` with multi-tenant workspace indexes.

---

## 3. Backend Schema & API Implementation

### Schema Definition:
```typescript
// packages/backend/convex/schema.ts
offboardingClearances: defineTable({
  workspaceId: v.id("workspaces"),
  employeeId: v.id("employees"),
  resignationId: v.optional(v.id("resignations")),
  stage: v.union(
    v.literal("pre_clearance"),
    v.literal("clearance"),
    v.literal("post_clearance"),
  ),
  separationMode: v.string(), // "resigned", "terminated", "absconding", "retired", "contract_end", "other"
  resignationDate: v.string(), // "YYYY-MM-DD"
  lastWorkingDay: v.string(), // "YYYY-MM-DD"
  noticePeriodDays: v.number(),
  noticeServed: v.boolean(),
  assignedHrOwnerId: v.optional(v.id("users")),
  exitReason: v.optional(v.string()),
  remarks: v.optional(v.string()),
  departmentChecklist: v.array(
    v.object({
      departmentKey: v.string(),
      departmentLabel: v.string(),
      status: v.union(v.literal("pending"), v.literal("completed"), v.literal("blocked")),
      responsibleOwner: v.string(),
      completedAt: v.optional(v.number()),
      completedBy: v.optional(v.id("users")),
      remarks: v.optional(v.string()),
    }),
  ),
  activityHistory: v.array(
    v.object({
      action: v.string(),
      fromStage: v.optional(v.string()),
      toStage: v.optional(v.string()),
      actorUserId: v.id("users"),
      actorName: v.string(),
      remarks: v.optional(v.string()),
      timestamp: v.number(),
    }),
  ),
  clearanceCompletedAt: v.optional(v.number()),
  exitFinalizedAt: v.optional(v.number()),
  createdAt: v.number(),
  updatedAt: v.number(),
})
  .index("by_workspace", ["workspaceId"])
  .index("by_employee", ["employeeId"])
  .index("by_workspace_stage", ["workspaceId", "stage"])
  .index("by_workspace_employee", ["workspaceId", "employeeId"]);
```

### Endpoints Implemented in `offboarding.ts`:
- `listOffboardingKanban`: Admin query listing Kanban records enriched with employee details, department NOC progress, and F&F settlement link.
- `getOffboardingDetails`: Admin query returning single offboarding record with full employee profile, resignation metadata, F&F status, and activity history.
- `initiateOffboarding`: Admin mutation initiating offboarding for an employee, populating the 5 default departmental checklist items, and synchronizing employee separation fields.
- `transitionOffboardingStage`: Admin mutation enforcing strict stage progression (`Pre Clearance → Clearance → Post Clearance`). Rejects stage skipping, duplicate transitions, and transitions to `post_clearance` with blocked/pending items.
- `updateChecklistItem`: Admin mutation allowing administrators to mark departmental items as `completed`, `pending`, or `blocked` (with mandatory remarks for blockers).
- `finalizeExitClosure`: Admin mutation executed in `post_clearance` to mark the employee `inactive`, `hasLeftOrganization: true`, and record rehire eligibility.

---

## 4. UI & Workflow Demonstration

### 1. Three-Column Kanban Board
- **Column 1 — Pre Clearance**: Displays employees whose exit process has been initiated but clearance has not started.
- **Column 2 — Clearance (In-Flight)**: Displays employees undergoing departmental clearance across IT, Finance, Admin, Reporting Manager, and HR.
- **Column 3 — Post Clearance**: Displays employees whose clearance activities are completed (100% NOC done) and awaiting final exit closure.

### 2. Kanban Cards Information Display
- Employee name & Employee ID number
- Department & Designation
- Separation Mode badge (`Resigned`, `Terminated`, etc.)
- Resignation date & Last Working Day (LWD)
- Department NOC Progress bar (`X / 5 Done (Y%)` with dynamic color coding: Amber for in-progress, Red for blocked items, Green for 100% completed)
- Sensitive employee information (PAN, Aadhaar, Bank Details) is strictly **hidden** from Kanban cards.

### 3. Detail Slide-Over Drawer
- **Separation & Notice Overview**: Separation mode, resignation date, LWD, notice period days, notice served status, and exit reason.
- **F&F Settlement Integration**: Shows live F&F settlement status, Net Settlement Payable amount, and a direct link (`Open F&F Settlement Wizard →`) to `/admin/payroll/final-settlement`.
- **Departmental Clearance Checklist (NOC)**: Interactive status toggles (`Completed`, `Pending`, `Blocked`) for all 5 departments with owner and completion timestamp.
- **Audit & Transition History Trail**: Chronological visual timeline recording every stage transition, checklist modification, actor name, timestamp, and justification remarks.

---

## 5. Verification Checklist & Results

| # | Requirement / Check | Status | Evidence / Notes |
|---|---|---|---|
| 1 | Admin can retrieve authorized offboarding records | **PASS** | Verified via `listOffboardingKanban` query; returns enriched active exit records. |
| 2 | Non-admin cannot access restricted clearance operations | **PASS** | Verified in `adminOffboardingPhase6.test.ts`: Regular member receives `requireRole` error. |
| 3 | Cross-workspace access is rejected | **PASS** | Verified in `adminOffboardingPhase6.test.ts`: Admin in Workspace A attempting to mutate Workspace B is rejected. |
| 4 | Valid Pre Clearance → Clearance transition | **PASS** | Successfully transitioned via `transitionOffboardingStage` with audit log recorded. |
| 5 | Valid Clearance → Post Clearance transition | **PASS** | Successfully transitioned once all 5 departmental items were marked completed. |
| 6 | Invalid stage skipping is rejected | **PASS** | Attempting Pre Clearance → Post Clearance throws `"Cannot skip 'Clearance' stage"`. |
| 7 | Mandatory clearance requirements are enforced | **PASS** | Attempting to complete with pending or blocked items throws explicit blocker errors. |
| 8 | Duplicate transition attempts are rejected | **PASS** | Transitioning to the same stage throws `"Clearance is already in stage ..."`. |
| 9 | Clearance updates create audit events | **PASS** | Every status update and checklist toggle appends an entry to `activityHistory` and Convex `auditLog`. |
| 10 | Unauthorized users cannot update clearance records | **PASS** | Server-side `requireRole(ctx, userId, args.workspaceId, ["admin"])` enforced on every mutation. |
| 11 | Existing F&F wizard calculations remain unchanged | **PASS** | Verified via `fnfSettlement.test.ts` (3/3 passing tests); zero modification to calculation engine. |
| 12 | Existing LWD validation remains enforced | **PASS** | Validated ISO date format and LWD propagation to employee master record. |
| 13 | Existing settlement locking remains enforced | **PASS** | Verified `isLocked` guard in `fnfSettlement.ts` remains active and unbypassed. |

---

## 6. Quality Gates & Test Results

### 1. Full Backend Test Suite
- **Command:** `bun test`
- **Results:** **391 passed, 0 failed across 41 test files** in `1396ms` (100% pass rate).
- **Phase 6 Test:** `adminOffboardingPhase6.test.ts` passed with 30 assertions.

### 2. TypeScript Compilation Check
- **Backend:** `bun run tsc --noEmit --project convex/tsconfig.json` → **0 errors**.
- **Frontend:** `bun run tsc --noEmit` → **0 errors**.

### 3. Biome Linter Check
- **Command:** `bun run biome lint "src/app/[locale]/(admin)/admin/employee/admin-ops/offboarding" "src/app/[locale]/(admin)/admin/employee/admin-ops/exit-monitor"`
- **Results:** Checked 2 files, **0 errors, 0 warnings**.

### 4. Next.js Production Build
- **Command:** `bun run build`
- **Results:** Clean production compilation; **466 static and dynamic routes generated**, all chunks optimized.

### 5. Live Browser QA (Subagent `125b14b1-068a-4d99-a60b-bad6c16f5bf5`)
- **Desktop (1440×900)**:
  - All 3 columns and 4 KPI cards rendered cleanly.
  - "Initiate Offboarding" modal submitted for employee `Rohit Sharma (EMP-8899)`.
  - Slide-over detail drawer verified: F&F deep-link, 5 departmental checklist items, and audit trail.
  - Updated `IT & Hardware Asset Recovery` to `Completed`: progress updated to `1 / 5 Done (20%)` and audit event appended.
  - Screenshots:
    * Kanban Board: `browser_sandbox/screenshots/step_16_shot_1.png`
    * Detail Drawer: `browser_sandbox/screenshots/step_16_shot_2.png`
- **Mobile (390×844)**:
  - Body and main bounding boxes measure `375.2px` (`<= 390px`); **zero horizontal overflow**.
  - All columns stack vertically in order: Pre Clearance (`y=907.2`), Clearance (`y=1242.95`), Post Clearance (`y=1440.05`).
  - Screenshots:
    * Mobile KPIs: `browser_sandbox/screenshots/step_18_shot_1.png`
    * Mobile Stacked Kanban: `browser_sandbox/screenshots/step_24_shot_1.png`
- **Route Alias Check (`/admin/employee/admin-ops/exit-monitor`)**:
  - Successfully verified at `1440×900` (HTTP 200). Renders identical state and active cards.
  - Screenshot: `browser_sandbox/screenshots/step_22_shot_1.png`

---

## 7. Preservation Boundaries

The following existing modules were strictly preserved and remain completely unaffected:
- Employee ESS 15-page suite.
- Admin authentication and RBAC boundary.
- Admin Home Phase 1, Employee Management Phase 2, Leave Management Phase 3, Attendance Management Phase 4, and Payroll Governance Phase 5.
- Existing six-step F&F wizard and financial settlement calculation engine.
- Statutory PF, ESI, PT, and TDS calculation engines.

---

## 8. Conclusion

Phase 6: Employee Separation & Offboarding Clearance Kanban is **COMPLETE and APPROVED**. All functional, UX, architectural, and security requirements have been verified with complete end-to-end evidence.

**Per instructions, work is stopped at Phase 6. Phase 7 has NOT been initiated.**
