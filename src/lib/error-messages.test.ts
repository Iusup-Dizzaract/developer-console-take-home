import { describe, expect, it } from "vitest";
import { ApiError } from "@/api/client";
import { errorMessage, fieldMessage } from "./error-messages";

describe("errorMessage", () => {
  it("maps a known code to text", () => {
    expect(errorMessage(new ApiError(409, "key_name_taken"))).toBe("An active key with this name already exists.");
  });

  it("never shows an unknown code", () => {
    expect(errorMessage(new ApiError(500, "internal"))).toBe("Something went wrong. Try again.");
    expect(errorMessage(new Error("boom"))).toBe("Something went wrong. Try again.");
  });
});

describe("fieldMessage", () => {
  it("maps field reasons", () => {
    expect(fieldMessage("too_long")).toBe("Use 40 characters or fewer.");
    expect(fieldMessage(undefined)).toBeUndefined();
  });
});
