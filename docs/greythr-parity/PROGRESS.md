# HR portal parity — progress (updated 2026-12-12)
DONE (built + spot-checked on localhost): Payroll Information, Inputs, Verify (12) + payroll-header wiring; Payroll Admin (9) + Setup (4).
DONE: Payroll Payout (4) + Published Info (10) — whole Payroll app done (46).
DONE: Employee app (17); Leave+Workflow+User Admin+Backroom (13).
DONE: System Settings (43); Reports (195 reports, Query Builder, Analytics Hub). ALL HR SCREENS BUILT (2026-12-12). Remaining: backends for UI-only screens; data-filled visual checks once payroll data exists; pushed on branch feat/greythr-parity, PR #2 (backend NOT deployed, by user choice).
Note: next.config.mjs HSTS header is now production-only (it forced Chrome to https://localhost and broke local testing).
 same as BRIEF.md + per-area route tables (see conversation).

## Route tables (greytHR path → local route; local admin root = /admin)
Payroll: see payroll/payroll-header.tsx (agent 1 wires every item). Payout → /admin/payroll/payout/{accounts-jv,bank-transfer,paynow,cheque-cash,payslips,hold-salary};
Published Info → /admin/payroll/published-info[/ctc-payslip|reimb-payslip|ytd-summary|pf-ytd|reimb-statement|loan-statement|it-statement|it-declaration|fbp-declaration];
Admin → /admin/payroll/admin/{form16,form24q,it-declaration,pan-status,revision-planner,remittances,payroll-release,poi-overview,pf-kyc}; Setup → /admin/payroll/setup/{pay-item-group,repository,sort-order,payslip-gallery}
Employee: placeholders (generic-*-template) under /admin/employee/{information,admin-ops,setup}/* + NEW information/employee-salary. greytHR: /ngapp/employee/info/*, /ngapp/employee/admin/*, setup.
Leave: /admin/leave/{employee-leave,holiday-list,leave-type-reviewer} (placeholders). Workflow: /admin/workflow/{leave-comp-off,rh-leave} (placeholders).
User Admin: /admin/user-administration/{payroll-items-access,regenerate-password,update-profile} (new).
Backroom: /admin/backroom/{update-employee-info,payroll-inputs-cleanup,it-carry-forward,it-recalculate,email-log} (new; UI-only actions).
System Settings (/admin/system-settings/): general/{sequence-number,password-options,company-particulars,multi-company,currency-mapping,service-provider};
employee/onboarding; payroll/{lwf-policies,cutoff,lookup-tables,filing-location,jv-template,bank-transfer-template,pt-location,pt-slabs,jv-category-map,processing-sequence};
income-tax/{tax-slab,form16-options,form24q,section-max-limit,form12ba-mapping,exemption-group-map,projection-map,it-declaration};
leave/{leave-type,leave-rules,weekend-policy,leave-scheme,event-reminder,leave-reason}; helpdesk/{options,category,reviewers};
misc/{page-static-content,access-tokens,email-alias,mail-event-handlers,event-notification,mail-templates,page-layouts,field-library,report-options}
greytHR paths for each: see hr-menus.md (captured URLs in the conversation map 1:1 by name).
