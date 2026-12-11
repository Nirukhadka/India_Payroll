import { WorkspaceProvider } from "@/lib/workspace-provider";
import { convexAuthNextjsToken } from "@convex-dev/auth/nextjs/server";
import { api } from "@v1/backend/convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Toaster } from "sonner";
import { CommandPalette } from "./_components/command-palette";
import { Sidebar } from "./_components/sidebar";
import { Topbar } from "./_components/topbar";

export default async function Layout({
  children,
}: { children: React.ReactNode }) {
  let user = null;
  let token: string | undefined = undefined;
  try {
    token = await convexAuthNextjsToken();
    if (!token) {
      return redirect("/");
    }
    user = await fetchQuery(api.users.getUser, {}, { token });
  } catch (error: unknown) {
    if (
      error &&
      typeof error === "object" &&
      "digest" in error &&
      typeof (error as { digest: unknown }).digest === "string" &&
      (error as { digest: string }).digest.startsWith("NEXT_REDIRECT")
    ) {
      throw error;
    }
    return redirect("/login?expired=1");
  }

  if (!user) {
    return redirect("/login");
  }

  // Server-side check for valid workspace membership
  try {
    interface WorkspaceMembership {
      _id: string;
      name: string;
      role: string;
      status?: "active" | "suspended" | "pending";
    }

    const workspaces = (await fetchQuery(
      api.orgs.myWorkspaces,
      {},
      { token },
    )) as WorkspaceMembership[];

    if (!workspaces || workspaces.length === 0) {
      console.log("[DashboardLayout] User has no workspaces.");
      return redirect("/onboarding");
    }

    const cookieStore = await cookies();
    const activeWsCookie =
      cookieStore.get("ws")?.value ||
      cookieStore.get("indiapay_active_ws")?.value;

    let activeWorkspace = workspaces.find((w) => w._id === activeWsCookie);
    if (!activeWorkspace) {
      activeWorkspace = workspaces[0];
    }

    if (!activeWorkspace || activeWorkspace.status === "suspended") {
      console.log("[DashboardLayout] Active workspace is invalid or suspended.");
      return redirect("/login?expired=1");
    }

    const explicitView = cookieStore.get("indiapay_view")?.value;
    if (
      (activeWorkspace.role === "admin" || activeWorkspace.role === "owner") &&
      explicitView !== "ess"
    ) {
      return redirect("/admin");
    }
  } catch (error: unknown) {
    if (
      error &&
      typeof error === "object" &&
      "digest" in error &&
      typeof (error as { digest: unknown }).digest === "string" &&
      (error as { digest: string }).digest.startsWith("NEXT_REDIRECT")
    ) {
      throw error;
    }
    console.error("[DashboardLayout] Workspace check error:", error);
    return redirect("/login?error=workspace_check_failed");
  }

  return (
    <WorkspaceProvider>
      <div className="min-h-screen w-full bg-[#F5F6F8] dark:bg-black md:flex">
        <Sidebar />
        <main className="flex min-w-0 flex-1 flex-col">
          <Topbar />
          <div className="min-h-0 flex-1">{children}</div>
          <footer className="py-6 text-center text-[11px] text-[#6B7A8C]">
            <span>Privacy Policy</span>
            <span className="mx-2">|</span>
            <span>Terms Of Service</span>
          </footer>
        </main>
      </div>
      <Toaster richColors position="top-right" />
      <CommandPalette />
    </WorkspaceProvider>
  );
}
