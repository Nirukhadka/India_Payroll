"use client";

import { WorkspaceProvider } from "@/lib/workspace-provider";

export default function SalaryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <WorkspaceProvider>{children}</WorkspaceProvider>;
}
