import { describe, it, expect } from "vitest";
import {
  formatCurrency,
  formatDate,
  formatFileSize,
  formatRelativeTime,
  getInitials,
  toDateTimeLocalValue,
} from "./format";

describe("formatCurrency", () => {
  it("formats integers with currency suffix", () => {
    expect(formatCurrency(1000)).toMatch(/1,000/);
    expect(formatCurrency(1000)).toContain("EGP");
  });

  it("accepts a custom currency", () => {
    expect(formatCurrency(50, "USD")).toContain("USD");
  });
});

describe("formatDate", () => {
  it("returns em-dash for null/undefined", () => {
    expect(formatDate(null)).toBe("—");
    expect(formatDate(undefined)).toBe("—");
  });

  it("returns em-dash for invalid date string", () => {
    expect(formatDate("not-a-date")).toBe("—");
  });

  it("formats a valid ISO date", () => {
    const result = formatDate("2024-01-15");
    expect(result).toMatch(/Jan/);
    expect(result).toMatch(/2024/);
  });
});

describe("formatFileSize", () => {
  it("returns 0 KB for falsy input", () => {
    expect(formatFileSize(null)).toBe("0 KB");
    expect(formatFileSize(0)).toBe("0 KB");
  });

  it("formats bytes", () => {
    expect(formatFileSize(500)).toBe("500 B");
  });

  it("formats kilobytes", () => {
    expect(formatFileSize(2048)).toBe("2.0 KB");
  });

  it("formats megabytes", () => {
    expect(formatFileSize(1024 * 1024)).toBe("1.00 MB");
  });
});

describe("formatRelativeTime", () => {
  it("returns empty string for falsy input", () => {
    expect(formatRelativeTime(null)).toBe("");
    expect(formatRelativeTime(undefined)).toBe("");
  });

  it("returns 'just now' for recent timestamps", () => {
    expect(formatRelativeTime(new Date())).toBe("just now");
  });
});

describe("getInitials", () => {
  it("returns TG fallback for empty input", () => {
    expect(getInitials(null)).toBe("TG");
    expect(getInitials("")).toBe("TG");
  });

  it("returns first two chars for single-word name", () => {
    expect(getInitials("Mohamed")).toBe("MO");
  });

  it("returns first + last initials for multi-word name", () => {
    expect(getInitials("John Doe")).toBe("JD");
    expect(getInitials("Ahmed Ali Hassan")).toBe("AH");
  });
});

describe("toDateTimeLocalValue", () => {
  it("produces yyyy-MM-ddTHH:mm format", () => {
    const date = new Date(2024, 0, 15, 9, 5);
    expect(toDateTimeLocalValue(date)).toBe("2024-01-15T09:05");
  });
});
