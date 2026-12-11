"use client";

import { determinePostLoginRedirect } from "@/lib/auth-redirect";
import { classifyOtpSendError } from "./otp-error";
import { useAuthActions } from "@convex-dev/auth/react";
import { Button } from "@v1/ui/button";
import { useConvex } from "convex/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const inputCls =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-mono outline-none focus:ring-2 focus:ring-ring";

export function isValidOtpEmail(email: string): boolean {
  const trimmed = email.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function EmailOtpSignin() {
  const { signIn } = useAuthActions();
  const convex = useConvex();
  const router = useRouter();
  const [step, setStep] = useState<"signIn" | { email: string }>("signIn");
  const [emailInput, setEmailInput] = useState("");
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const syncAutofill = () => {
      const domVal = emailRef.current?.value ?? "";
      if (domVal && domVal !== emailInput) {
        setEmailInput(domVal);
      }
    };
    syncAutofill();
    const t1 = setTimeout(syncAutofill, 150);
    const t2 = setTimeout(syncAutofill, 600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [step]);
  const [pending, setPending] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleSendCode = async (rawEmail: string) => {
    const emailVal = rawEmail.trim().toLowerCase();
    if (pending) return;
    if (!emailVal || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      setError("Please enter a valid email address.");
      return;
    }
    setError(null);
    setInfo(null);
    setPending(true);
    try {
      await signIn("resend-otp", { email: emailVal });
      setStep({ email: emailVal });
    } catch (err) {
      setError(classifyOtpSendError(err));
    } finally {
      setPending(false);
    }
  };

  const isSendDisabled = pending || !isValidOtpEmail(emailInput);

  if (step === "signIn") {
    return (
      <form
        noValidate
        className="flex flex-col gap-3 w-64"
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          void handleSendCode(emailInput);
        }}
      >
        <input
          ref={emailRef}
          name="email"
          type="email"
          autoComplete="email"
          value={emailInput}
          onChange={(e) => setEmailInput(e.target.value)}
          onInput={(e) => setEmailInput((e.target as HTMLInputElement).value)}
          placeholder="you@example.com"
          className={inputCls}
        />
        <Button
          type="button"
          variant="outline"
          className="font-mono"
          disabled={isSendDisabled}
          onClick={() => void handleSendCode(emailInput)}
        >
          {pending ? "Sending…" : "Send code"}
        </Button>
        {error && <p className="text-xs text-red-500">{error}</p>}
      </form>
    );
  }

  return (
    <form
      className="flex flex-col gap-3 w-64"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        const fd = new FormData(e.currentTarget);
        const codeVal = (fd.get("code") as string)?.trim() ?? "";
        fd.set("code", codeVal);
        if (!fd.has("flow")) {
          fd.set("flow", "signIn");
        }
        setPending(true);
        void signIn("resend-otp", { email: step.email, code: codeVal })
          .then(async () => {
            const destination = await determinePostLoginRedirect(convex);
            window.location.replace(destination);
          })
          .catch((err) => {
            console.error("OTP verification error:", err);
            const msg = (err as Error)?.message;
            if (
              !msg ||
              msg.includes("reading 'redirect'") ||
              msg.includes("Cannot read properties of null")
            ) {
              setError("Invalid or expired code. Please try again.");
            } else {
              setError(msg);
            }
          })
          .finally(() => setPending(false));
      }}
    >
      <p className="text-xs text-muted-foreground">
        Code sent to <span className="font-mono">{step.email}</span>
      </p>
      <input
        name="code"
        type="text"
        inputMode="numeric"
        minLength={6}
        maxLength={6}
        pattern="[0-9]{6}"
        required
        placeholder="6-digit code"
        className={inputCls}
      />
      <input name="email" value={step.email} type="hidden" />
      <Button type="submit" className="font-mono" disabled={pending || resending}>
        {pending ? "Verifying…" : "Verify"}
      </Button>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <button
          type="button"
          className="underline disabled:opacity-50"
          disabled={pending || resending}
          onClick={async () => {
            setError(null);
            setInfo(null);
            setResending(true);
            try {
              await signIn("resend-otp", { email: step.email });
              setInfo("A new code has been sent.");
            } catch (err) {
              setError(classifyOtpSendError(err));
            } finally {
              setResending(false);
            }
          }}
        >
          {resending ? "Resending…" : "Resend Code"}
        </button>
        <button
          type="button"
          className="underline"
          onClick={() => {
            setError(null);
            setInfo(null);
            setStep("signIn");
          }}
        >
          Use a different email
        </button>
      </div>
      {info && <p className="text-xs text-emerald-600">{info}</p>}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </form>
  );
}
