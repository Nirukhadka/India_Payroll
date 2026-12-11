"use client";

import { usePathname } from "next/navigation";
import { type MenuGroup, ModuleHeader } from "../_hr-kit/hr-kit";

const B = "/admin/system-settings";
const group = (label: string, items: [string, string][]): MenuGroup => ({
  label,
  items: items.map(([l, p]) => ({ label: l, href: `${B}/${p}` })),
});

/** greytHR System Settings menus (same order and labels as greytHR). */
export const SYSTEM_SETTINGS_MENUS: MenuGroup[] = [
  group("General", [
    ["Company Settings", "general/company-info"],
    ["General Options", "general/preferences"],
    ["Sequence Number", "general/sequence-number"],
    ["Password Options", "general/password-options"],
    ["List of Values", "general/lov"],
    ["Bank Branch", "general/bank-branch"],
    ["Company Bank Details", "general/company-bank"],
    ["Company Particulars", "general/company-particulars"],
    ["States", "general/state"],
    ["Multi Company Info", "general/multi-company"],
    ["Currency Mapping", "general/currency-mapping"],
    ["Service Provider", "general/service-provider"],
  ]),
  group("Employee", [
    ["Employee No Series", "employee/emp-no-series"],
    ["Employee Options", "employee/preferences"],
    ["Employee onboarding", "employee/onboarding"],
    ["Category Group", "employee/transitiongroup"],
    ["Employee Position", "employee/positions"],
    ["Leaving Reason", "employee/leaving-reason"],
    ["Employee Directory Config", "employee/dirconfig"],
  ]),
  group("Payroll", [
    ["Payroll Preferences", "payroll/preferences"],
    ["LWF Policies", "payroll/lwf-policies"],
    ["Category Based Cutoff", "payroll/cutoff"],
    ["Lookup Tables", "payroll/lookup-tables"],
    ["PF, PT, ESI & LWF Filing Location", "payroll/filing-location"],
    ["JV Template", "payroll/jv-template"],
    ["Bank Transfer Template", "payroll/bank-transfer-template"],
    ["Profession Tax Location", "payroll/pt-location"],
    ["Profession Tax Slabs", "payroll/pt-slabs"],
    ["JV Category Map", "payroll/jv-category-map"],
    ["Processing Sequence", "payroll/processing-sequence"],
  ]),
  group("Income Tax", [
    ["Tax Slab", "income-tax/tax-slab"],
    ["Form 16 Options", "income-tax/form16-options"],
    ["Form 138 (Form 24Q)", "income-tax/form24q"],
    ["IT Section-Max Limit", "income-tax/section-max-limit"],
    ["Form 12BA Mapping", "income-tax/form12ba-mapping"],
    ["Exemption Group Map", "income-tax/exemption-group-map"],
    ["Projection Map", "income-tax/projection-map"],
    ["IT Declaration", "income-tax/it-declaration"],
    ["Advanced Settings", "income-tax/preferences"],
  ]),
  group("Leave", [
    ["Leave Options", "leave/preferences"],
    ["Leave Type", "leave/leave-type"],
    ["Leave Rules", "leave/leave-rules"],
    ["Weekend Policy", "leave/weekend-policy"],
    ["Leave Scheme", "leave/leave-scheme"],
    ["Leave Event Reminder", "leave/event-reminder"],
    ["Leave Reason", "leave/leave-reason"],
  ]),
  group("Integrations", [["Apps & Connectors", "integrations"]]),
  group("Help Desk", [
    ["Help Desk Options", "helpdesk/options"],
    ["Help Desk Category", "helpdesk/category"],
    ["Help Desk Reviewers", "helpdesk/reviewers"],
  ]),
  group("Miscellaneous", [
    ["Page Static Content", "misc/page-static-content"],
    ["Access Tokens", "misc/access-tokens"],
    ["Email Alias", "misc/email-alias"],
    ["Mail Event Handlers", "misc/mail-event-handlers"],
    ["Event Notification", "misc/event-notification"],
    ["Mail Template List", "misc/mail-templates"],
    ["Page Layouts", "misc/page-layouts"],
    ["Field Library", "misc/field-library"],
    ["Report Options", "misc/report-options"],
  ]),
];

/** Breadcrumb label for the current route (longest matching menu href wins). */
export function systemSettingsCrumb(pathname: string): string {
  const match = SYSTEM_SETTINGS_MENUS.flatMap((m) => m.items)
    .filter((i) => pathname.endsWith(i.href) || pathname.includes(`${i.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return match?.label ?? "System Settings";
}

export function SystemSettingsHeader() {
  const pathname = usePathname() ?? "";
  return (
    <ModuleHeader
      appName="System Settings"
      menus={SYSTEM_SETTINGS_MENUS}
      crumb={systemSettingsCrumb(pathname)}
    />
  );
}
