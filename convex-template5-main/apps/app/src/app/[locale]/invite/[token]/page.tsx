"use client";

import { api } from "@v1/backend/convex/_generated/api";
import { useConvexAuth, useMutation } from "convex/react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export default function InviteActivationPage() {
  const params = useParams<{ locale: string; token: string }>();
  const router = useRouter();
  const { isLoading, isAuthenticated } = useConvexAuth();
  const activateInvitation = useMutation(api.employeeInvitations.activateInvitation);
  const [status, setStatus] = useState<"activating" | "success" | "error">("activating");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const startedRef = useRef(false);

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      const redirectUrl = encodeURIComponent(`/${params.locale}/invite/${params.token}`);
      router.replace(`/${params.locale}/login?redirect=${redirectUrl}`);
      return;
    }
    if (startedRef.current) return;
    startedRef.current = true;

    activateInvitation({ token: params.token })
      .then(() => {
        setStatus("success");
        setTimeout(() => {
          router.replace(`/${params.locale}/salary/payslip`);
        }, 1000);
      })
      .catch((err) => {
        setStatus("error");
        setErrorMsg(err instanceof Error ? err.message : "Failed to activate invitation.");
      });
  }, [isLoading, isAuthenticated, params.locale, params.token, activateInvitation, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-lg font-semibold text-slate-900">Employee Account Activation</h1>
        {status === "activating" && (
          <p className="mt-3 text-sm text-slate-600">Activating your Employee Self-Service account...</p>
        )}
        {status === "success" && (
          <p className="mt-3 text-sm text-emerald-700">
            Account activated! Redirecting to Employee Self-Service...
          </p>
        )}
        {status === "error" && (
          <div className="mt-3 space-y-3">
            <p className="text-sm text-red-600">{errorMsg}</p>
            <button
              type="button"
              onClick={() => router.replace(`/${params.locale}/login`)}
              className="rounded bg-[#2d5be3] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              Go to Login
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
