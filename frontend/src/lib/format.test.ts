import { describe, expect, it } from "vitest";
import { addDaysYmd, cairoYmd, clampDay, fmtEGP, fmtTime } from "./format";

describe("format", () => {
  it("counts a day in Cairo time, not UTC", () => {
    // 23:30 in Cairo on 7 December is 21:30 UTC; 00:30 on the 8th is 22:30 UTC.
    expect(cairoYmd(new Date("2026-12-07T21:30:00Z"))).toBe("2026-12-07");
    expect(cairoYmd(new Date("2026-12-07T22:30:00Z"))).toBe("2026-12-08");
  });

  it("moves days across months and years", () => {
    expect(addDaysYmd("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDaysYmd("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDaysYmd("2026-12-07", -29)).toBe("2026-11-08");
  });

  it("brings a typed day back inside the days that can be picked", () => {
    expect(clampDay("2026-12-31", "2026-11-08", "2026-12-08")).toBe("2026-12-08");
    expect(clampDay("0002-12-01", "2026-11-08", "2026-12-08")).toBe("2026-11-08");
    expect(clampDay("2026-12-01", "2026-11-08", "2026-12-08")).toBe("2026-12-01");
    expect(clampDay("", "2026-11-08", "2026-12-08")).toBe("2026-12-08");
  });

  it("shows times in Cairo and money in EGP", () => {
    expect(fmtTime("2026-12-07T12:30:00Z")).toBe("14:30");
    expect(fmtEGP(1250)).toBe("1,250\u2009EGP");
  });
});
