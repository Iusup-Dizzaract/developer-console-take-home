import { describe, expect, it } from "vitest";
import { formatNanoUsd, sumNano } from "./money";

describe("formatNanoUsd", () => {
  it("formats dollars and cents", () => {
    expect(formatNanoUsd("1840250000000")).toBe("$1,840.25");
    expect(formatNanoUsd("1000000000")).toBe("$1.00");
    expect(formatNanoUsd("0")).toBe("$0.00");
  });

  it("rounds half up to the cent", () => {
    expect(formatNanoUsd("2412861937000")).toBe("$2,412.86");
    expect(formatNanoUsd("5000000")).toBe("$0.01");
    expect(formatNanoUsd("1995000000")).toBe("$2.00");
  });

  it("does not show a non-zero amount as zero", () => {
    expect(formatNanoUsd("448000")).toBe("<$0.01");
  });

  it("keeps precision above the safe integer range", () => {
    expect(formatNanoUsd("90071992547409930000000")).toBe("$90,071,992,547,409.93");
  });
});

describe("sumNano", () => {
  it("adds without floating point", () => {
    expect(sumNano(["100000000", "200000000"])).toBe("300000000");
    expect(sumNano([])).toBe("0");
  });
});
