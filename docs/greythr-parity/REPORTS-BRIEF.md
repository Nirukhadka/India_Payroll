# Brief: reports "same to same" as greytHR

Problem: in IndiaPay, clicking a report opened a generic modal with fake numbers. greytHR opens each report on its own page
(https://victorchasex.greythr.com/ngapp/reports/reports/report-ui) with that report's own form: label-left fields
(required ones red with "Please Select … field" messages), e.g. "Group By [Category Type ▾][click to select values]",
"Employees In [Category Type ▾][click to select values]", radio groups (Employee Type: Active / Past / Both), report-specific
radios/checkboxes/dates, and a bottom bar "Generate | Options | Cancel" (Options reveals extra option fields).

32 reports already have dedicated pages (apps/app/src/app/[locale]/(admin)/admin/reports/<slug>/, listed in
reports/dedicated-routes.ts) — don't touch them. The other 163 are in docs/greythr-parity/report-specs/_todo.json
({id, name, category}); the gallery now routes them to /admin/reports/view/<id>.

## Rules
- greytHR is the user's live tenant: READ ONLY. You may click a report name in the gallery (opens its form) and click
  "Options" (reveals fields). NEVER click Generate, Save Options, Schedule, Email, Download or anything else. Never process payroll.
- Browser: ONLY Chrome deviceId f234c9f2-010e-48b4-8c12-af7dd1b22fd9 (select_browser it if asked; never the Linux browser).
  Create your own tab; close it at the end; never touch other tabs.
- Never use the user's real name/email. No commits. No Convex deploy.
- No Claude attribution anywhere.

## Spec format (one file per report: docs/greythr-parity/report-specs/<id>.json)
{
  "id": "<registry id>", "name": "<exact greytHR title>", "category": "<category>",
  "fields": [ { "label": "Group By", "required": true, "kind": "groupBy" | "select" | "multiselect" | "radio" | "checkbox"
               | "date" | "month" | "year" | "text" | "number" | "employees",
               "options": ["Active Employees", "Past Employees", "Both"], "default": "Active Employees",
               "error": "Please Select Group By field" } ],
  "options": [ ...same shape: the fields revealed by the Options button... ],
  "notes": "anything unusual (tabs, sections, info text)"
}
For "groupBy"/"Employees In" style pairs (Category Type dropdown + value picker) record the dropdown's options
(open it — it's a select, safe) in "options". Use get_page_text / DOM reads (javascript_tool read-only) rather than many screenshots.
