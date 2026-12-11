"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { api } from "@v1/backend/convex/_generated/api";
import { useConvex } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";

export function EmployeeIdSignin() {
  const { signIn } = useAuthActions();
  const convex = useConvex();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) return;
    setPending(true);
    try {
      const { email } = await convex.query(
        api.employeeInvitations.resolveEmployeeLoginEmail,
        { identifier: identifier.trim() },
      );
      await signIn("password", { email, password, flow: "signIn" });
      toast.success("Signed in successfully.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid Employee ID or password.");
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-3 border-t border-slate-200 pt-5">
      <div className="text-xs font-semibold text-slate-700">
        Employee Login (Employee ID &amp; Password)
      </div>
      <input
        type="text"
        value={identifier}
        onChange={(e) => setIdentifier(e.target.value)}
        placeholder="Employee ID (e.g. QA-P4-1842)"
        className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
        required
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
        className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
        required
      />
      <button
        type="submit"
        disabled={pending || !identifier.trim() || !password}
        className="w-full rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
      >
        {pending ? "Signing in..." : "Sign in with Employee ID"}
      </button>
    </form>
  );
}
