import type { ApiErrorItem } from "@/types";

export class ApiClientError extends Error {
  status: number;
  code?: string;
  errors?: ApiErrorItem[];

  constructor(
    message: string,
    status = 500,
    code?: string,
    errors?: ApiErrorItem[]
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

export function extractErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (error instanceof ApiClientError) {
    if (error.errors && error.errors.length > 0) {
      return error.errors.map((e) => e.message).join(" ");
    }
    return error.message || fallback;
  }
  if (error instanceof Error) {
    return error.message || fallback;
  }
  return fallback;
}
