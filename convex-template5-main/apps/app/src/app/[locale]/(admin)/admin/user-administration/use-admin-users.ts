"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";

/** Workspace users (members) for the User Administration "User" pickers. */
export function useAdminUsers() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  return useQuery(api.userAdministration.listUsersWithRoles, ws ? { workspaceId: ws } : "skip");
}
