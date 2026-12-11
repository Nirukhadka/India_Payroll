import type { ReactNode } from "react";
import { SystemSettingsHeader } from "./system-settings-header";

export default function SystemSettingsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F5F6F8] text-slate-800">
      <SystemSettingsHeader />
      <div className="space-y-4 px-4 py-4 pb-16 sm:px-6">{children}</div>
    </div>
  );
}
