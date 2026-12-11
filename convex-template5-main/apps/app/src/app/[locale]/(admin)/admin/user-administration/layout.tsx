"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { type MenuGroup, ModuleHeader } from "../_hr-kit/hr-kit";

const MENUS: MenuGroup[] = [
  {
    label: "User",
    items: [
      { label: "User Roles", href: "/admin/user-administration/roles" },
      { label: "Payroll Items Access Control", href: "/admin/user-administration/payroll-items-access" },
      { label: "Regenerate User Password", href: "/admin/user-administration/regenerate-password" },
      { label: "Update User Profile", href: "/admin/user-administration/update-profile" },
    ],
  },
  {
    label: "Linked Employee Account",
    items: [{ label: "Linked Employee", href: "/admin/user-administration/linked-employees" }],
  },
];

export default function UserAdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const crumb =
    MENUS.flatMap((m) => m.items).find((i) => pathname.endsWith(i.href))?.label ??
    (pathname.endsWith("/users") ? "User Listing" : "User Administration");

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F5F6F8] text-slate-800">
      <ModuleHeader appName="User Administration" menus={MENUS} crumb={crumb} />
      <div className="space-y-4 px-4 py-4 pb-16 sm:px-6">{children}</div>
    </div>
  );
}
