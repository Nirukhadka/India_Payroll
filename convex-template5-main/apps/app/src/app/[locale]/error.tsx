"use client";

import { cleanClientSessionStorage } from "@/lib/logout";
import { Button } from "@v1/ui/button";
import { useEffect } from "react";

const SESSION_ERROR_PATTERNS = [
  "Session has been revoked",
  "Session has expired",
  "Active session required",
  "Invalid session identifier",
  "Not authenticated",
];

function isSessionAuthError(error: Error & { digest?: string }): boolean {
  const msg = error?.message ?? "";
  return SESSION_ERROR_PATTERNS.some((p) => msg.includes(p));
}

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const isAuthError = isSessionAuthError(error);

  useEffect(() => {
    if (isAuthError) {
      cleanClientSessionStorage();
      window.location.replace("/login?expired=1");
      return;
    }
    console.error(error);
  }, [error, isAuthError]);

  if (isAuthError) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center gap-2 bg-secondary px-6 text-center dark:bg-black">
        <p className="text-sm text-primary/70">Session ended. Redirecting to login…</p>
      </div>
    );
  }
  return (
    <div className="flex h-screen w-screen flex-col items-center justify-center gap-4 bg-secondary px-6 text-center dark:bg-black">
      <h1 className="font-mono text-lg font-medium text-primary">
        Something went wrong
      </h1>
      <p className="max-w-md text-sm text-primary/60">
        An unexpected error occurred. You can try again, or head back to the
        dashboard.
      </p>
      {error && (
        <pre className="max-w-2xl text-left bg-destructive/10 text-destructive p-4 rounded text-xs overflow-auto font-mono max-h-60 border border-destructive/20">
          {error.message || String(error)}
          {error.stack && `\n\n${error.stack}`}
        </pre>
      )}
      <div className="flex gap-2">
        <Button onClick={() => reset()}>Try again</Button>
        <Button
          variant="outline"
          onClick={() => {
            window.location.href = "/";
          }}
        >
          Go home
        </Button>
      </div>
    </div>
  );
}
