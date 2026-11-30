import React from "react";

export default function PublicLoading() {
  return (
    <div
      role="status"
      aria-label="Loading page content"
      className="flex min-h-[60vh] items-center justify-center"
    >
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-teal-200 border-t-teal-700" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
