import { describe, expect, it } from "vitest";
import { formatDate, formatDateTime } from "./dates";

describe("dates", () => {
  it("formats in UTC whatever the local time zone is", () => {
    expect(formatDate("2026-03-01T23:30:00Z")).toBe("Mar 1, 2026");
    expect(formatDate("2026-12-31T00:05:00Z")).toBe("Dec 31, 2026");
  });

  it("adds the time with a UTC label", () => {
    expect(formatDateTime("2026-03-01T23:30:00Z")).toBe("Mar 1, 2026, 23:30 UTC");
  });
});
