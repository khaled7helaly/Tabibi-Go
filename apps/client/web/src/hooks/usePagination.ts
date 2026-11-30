"use client";

import { useCallback, useState } from "react";

export function usePagination(initialPage = 1) {
  const [page, setPage] = useState(initialPage);

  const resetPage = useCallback(() => setPage(1), []);

  return {
    page,
    setPage,
    resetPage
  };
}
