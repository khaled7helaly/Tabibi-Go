"use client";

import React, { useEffect } from "react";

export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log to error monitoring service when available
    console.error("[GlobalError]", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 font-sans">
        <div className="mx-auto max-w-md text-center">
          <div className="mb-4 text-5xl">⚕️</div>
          <h1 className="mb-2 text-2xl font-bold text-slate-900">
            Something went wrong
          </h1>
          <p className="mb-6 text-slate-600">
            An unexpected error occurred. Please try again or contact support if
            the problem persists.
          </p>
          {error.digest && (
            <p className="mb-4 font-mono text-xs text-slate-400">
              Error ID: {error.digest}
            </p>
          )}
          <button
            onClick={reset}
            className="rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
