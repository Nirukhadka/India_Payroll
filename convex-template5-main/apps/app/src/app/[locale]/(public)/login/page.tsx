import { AuthForm } from "@/components/auth-form";
import { EmailOtpSignin } from "@/components/email-otp-signin";
import { ExtensionErrorGuard } from "@/components/extension-error-guard";
import Image from "next/image";

export const metadata = {
  title: "Login",
};

export default function Page({
  searchParams,
}: {
  searchParams?: { unauthorized?: string; expired?: string };
}) {
  const isUnauthorized = searchParams?.unauthorized === "1";
  const isExpired = searchParams?.expired === "1";

  return (
    <div className="h-screen w-screen flex flex-col items-center justify-center">
      <ExtensionErrorGuard />
      <div className="flex flex-col items-center justify-center gap-4 py-8">
        <Image src="/logo.png" alt="logo" width={96} height={96} />
        {isUnauthorized && (
          <div className="w-72 rounded-md border border-amber-200 bg-amber-50 p-2.5 text-center text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
            Access denied: Your account is suspended or not authorized for this workspace.
          </div>
        )}
        {isExpired && !isUnauthorized && (
          <div className="w-72 rounded-md border border-slate-200 bg-slate-50 p-2.5 text-center text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            Your session has ended. Please sign in again.
          </div>
        )}
        <AuthForm />
        <div className="flex w-72 items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          one-time email code
          <span className="h-px flex-1 bg-border" />
        </div>
        <EmailOtpSignin />
      </div>
    </div>
  );
}
