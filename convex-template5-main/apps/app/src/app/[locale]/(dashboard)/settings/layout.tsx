"use client";
import { RoleGuard } from "@/components/role-guard";
import { useWorkspace } from "@/lib/useWorkspace";
import { I18nProviderClient, useScopedI18n } from "@/locales/client";
import { buttonVariants } from "@v1/ui/button";
import { cn } from "@v1/ui/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LayoutContainer = ({ children }: { children: React.ReactNode }) => {
  const t = useScopedI18n("settings.sidebar");
  const pathname = usePathname();
  const { workspaces, current } = useWorkspace();
  const role = workspaces.find((w) => w._id === current)?.role;
  const isAdminOrOwner = role === "owner" || role === "admin";
  const normalized = pathname.replace(/^\/(en|es|fr)(?=\/|$)/, "") || "/";
  const isSettingsPath = normalized === "/settings";
  const isBillingPath = normalized === "/settings/billing";
  return (
    <div className="flex h-full w-full px-6 py-8">
      <div className="mx-auto flex h-full w-full max-w-screen-xl gap-12">
        <div className="hidden w-full max-w-64 flex-col gap-0.5 lg:flex">
          <Link
            href="/settings"
            className={cn(
              `${buttonVariants({ variant: "ghost" })} ${isSettingsPath && "bg-primary/5"}`,
              "justify-start rounded-md",
            )}
          >
            <span
              className={cn(
                `text-sm text-primary/80 ${isSettingsPath && "font-medium text-primary"}`,
              )}
            >
              {t("general")}
            </span>
          </Link>
          {isAdminOrOwner && (
            <Link
              href="/settings/billing"
              className={cn(
                `${buttonVariants({ variant: "ghost" })} ${isBillingPath && "bg-primary/5"} justify-start rounded-md`,
              )}
            >
              <span
                className={cn(
                  `text-sm text-primary/80 ${isBillingPath && "font-medium text-primary"}`,
                )}
              >
                {t("billing")}
              </span>
            </Link>
          )}
        </div>
        {children}
      </div>
    </div>
  );
};

export default function Layout({
  children,
  params,
}: { children: React.ReactNode; params: { locale: string } }) {
  return (
    <RoleGuard allowedRoles={["admin", "member"]}>
      <I18nProviderClient locale={params.locale}>
        <LayoutContainer>{children}</LayoutContainer>
      </I18nProviderClient>
    </RoleGuard>
  );
}
