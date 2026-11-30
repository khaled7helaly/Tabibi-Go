import React from "react";

export default function ProviderLoading() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="flex min-h-[50vh] items-center justify-center"
    >
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-teal-200 border-t-teal-700" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
