"use client";

import React, { useEffect } from "react";

export default function ProviderError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[ProviderError]", error);
  }, [error]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center px-6 py-16">
      <div className="mx-auto max-w-sm text-center">
        <div className="mb-4 text-4xl">⚠️</div>
        <h2 className="mb-2 text-lg font-bold text-slate-900">
          Something went wrong
        </h2>
        <p className="mb-6 text-sm text-slate-600">
          We couldn&apos;t load this section. Please try again.
        </p>
        <button
          onClick={reset}
          className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
