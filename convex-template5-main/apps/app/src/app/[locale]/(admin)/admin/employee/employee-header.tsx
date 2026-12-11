"use client";

import { type MenuGroup, ModuleHeader } from "../_hr-kit/hr-kit";

const B = "/admin/employee";

/** greytHR Employee app menus (labels exactly as greytHR). */
const MENUS: MenuGroup[] = [
  {
    label: "Main",
    items: [
      { label: "Analytics Hub", href: `${B}/main/analytics` },
      { label: "Employee Directory", href: `${B}/main/directory` },
      { label: "Organization Chart", href: `${B}/main/org-chart` },
    ],
  },
  {
    label: "Information",
    items: [
      { label: "Employee Profile", href: `${B}/information/profile` },
      { label: "Bank/PF/ESI", href: `${B}/information/bank-pf-esi` },
      { label: "Card Details", href: `${B}/information/card-details` },
      { label: "Passport & Visa", href: `${B}/information/passport-visa` },
      { label: "Registration Details", href: `${B}/information/registration` },
      { label: "Position History", href: `${B}/information/position-history` },
      {
        label: "Previous Employment",
        href: `${B}/information/previous-employment`,
      },
      { label: "Separation", href: `${B}/information/separation` },
      { label: "Employee Documents", href: `${B}/information/documents` },
      { label: "Employee Salary", href: `${B}/information/employee-salary` },
    ],
  },
  {
    label: "Admin",
    items: [
      { label: "Excel Import", href: `${B}/admin-ops/excel-import` },
      { label: "Bulk Photo Upload", href: `${B}/admin-ops/bulk-photo-upload` },
      {
        label: "Bulk Document Upload",
        href: `${B}/admin-ops/bulk-document-upload`,
      },
      { label: "Bulletin Board", href: `${B}/admin-ops/bulletin-board` },
      {
        label: "Mass Communication",
        href: `${B}/admin-ops/mass-communication`,
      },
      {
        label: "Identity Verification",
        href: `${B}/admin-ops/identity-verification`,
      },
      { label: "Contract Details", href: `${B}/admin-ops/contract-details` },
      { label: "Data Drive", href: `${B}/admin-ops/data-drive` },
      { label: "Off-boarding", href: `${B}/admin-ops/offboarding` },
    ],
  },
  {
    label: "Setup",
    items: [
      {
        label: "Company Policies & Forms",
        href: `${B}/setup/company-policies`,
      },
      { label: "Employee Segment", href: `${B}/setup/segments` },
      { label: "Employee Filter", href: `${B}/setup/filters` },
    ],
  },
];

export interface EmployeeHeaderProps {
  /** Kept for existing callers; the active menu is derived from the URL. */
  currentCategory?: "main" | "information" | "admin" | "setup" | "overview";
  currentPageTitle?: string;
}

export function EmployeeHeader({ currentPageTitle }: EmployeeHeaderProps) {
  return (
    <ModuleHeader
      appName="Employee"
      menus={MENUS}
      crumb={
        currentPageTitle && currentPageTitle !== "Overview"
          ? `Employee > ${currentPageTitle}`
          : "Employee"
      }
    />
  );
}
