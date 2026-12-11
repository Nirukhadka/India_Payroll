# GreytHR-to-IndiaPay Workforce Management Parity Matrix

**Reference:** `https://victorchasex.greythr.com/` (Strict Read-Only REA, `1440x900`)
**Target:** `http://127.0.0.1:3000/en/admin/workflow/*` (`1440x900`)
**Backend:** `packages/backend/convex/workflowEngine.ts` + `workflowOperations.ts`

---

## A. Reconnaissance & Functional Parity (All 11 Pages)

| # | Module / Setup Page | GreytHR Route | IndiaPay Route | REA Screenshot | IndiaPay Screenshot | Status |
| :---: | :--- | :--- | :--- | :--- | :--- | :---: |
| 1 | **Leave** | `/nx/workflow/module/leave` | `/en/admin/workflow/leave` | `step_4_shot_1_leave_review_pending.png` | `step_265.png` | **PASS** |
| 2 | **Leave Comp Off** | `/nx/workflow/module/comp-off` | `/en/admin/workflow/leave-comp-off` | `step_27_shot_1_comp-off_review_pending.png` | `step_277_shot_1_wf_comp_off_completed_persisted.png` | **PASS** |
| 3 | **Leave Cancel** | `/nx/workflow/module/cancel` | `/en/admin/workflow/leave-cancel` | `step_27_shot_3_cancel_review_pending.png` | `step_289_shot_1_wf_leave_cancel_modal.png` | **PASS** |
| 4 | **Help Desk** | `/nx/workflow/module/trouble-ticket` | `/en/admin/workflow/help-desk` | `262489bd-.../final_step_115.png` | `step_310_shot_1_defect3_help_desk_table.png` | **PASS** |
| 5 | **Restricted Holiday Leave** | `/nx/workflow/module/restricted-holiday-leave` | `/en/admin/workflow/rh-leave` | `262489bd-.../final_step_115.png` | `step_285_shot_1_wf_rh_leave_withdrawn.png` | **PASS** |
| 6 | **Employee Onboarding** | `/ngxa/workflow/review/onboarding` | `/en/admin/workflow/employee-onboarding` | `step_39_shot_1_onboarding_filter.png` | `step_255_shot_1_wf_employee-onboarding.png` | **PASS** |
| 7 | **Resignation** | `/nx/workflow/module/employee-resignation` | `/en/admin/workflow/resignation` | `262489bd-.../final_step_115.png` | `step_293_shot_1_wf_resignation_review_modal_exact.png` | **PASS** |
| 8 | **Confirmation** | `/nx/workflow/module/e-confirmation` | `/en/admin/workflow/confirmation` | `262489bd-.../final_step_115.png` | `step_289_shot_3_wf_confirmation_signoff_modal.png` | **PASS** |
| 9 | **Workflow Delegates** | `/ngapp/workflow/setup/v2/workflow/workflow-delegates` | `/en/admin/workflow/setup/delegates` | `step_47_shot_1_workflow_delegates.png` | `step_220_shot_1_wf_02_delegates_persisted.png` | **PASS** |
| 10 | **Workflow Reviewer Types** | `/ngxa/workflow/setup/reviewers-types` | `/en/admin/workflow/setup/reviewer-types` | `step_54_shot_1_workflow_reviewers_types.png` | `step_306_shot_1_defect1_reviewer_types_filter.png` | **PASS** |
| 11 | **Workflow Levels** | `/ngxa/workflow/setup/workflow-levels` | `/en/admin/workflow/setup/levels` | `step_62_shot_1_workflow_levels_active.png` | `step_247_shot_1_wf_05_policy_activated_persisted.png` | **PASS** |

---

## B. Security & Authorization
- All queries and mutations in `workflowEngine.ts` enforce `getAuthUserId`, `requireMember`, and `requireRole(..., ["admin"])`.
- Workspace isolation enforced on `workflowDelegates`, `workflowReviewerTypes`, `workflowPolicies`, `workflowRequests`, and `workflowHistory`.

## C. Unverified Behaviours (Official GreytHR Read-Only Policy)
- Mutating actions in official GreytHR (`Approve`, `Reject`, `Withdraw`, `Save`, `Deactivate`, `Activate`, `Delete`) were deliberately **NOT TESTED** in GreytHR and verified exclusively in IndiaPay's isolated staging environment.
