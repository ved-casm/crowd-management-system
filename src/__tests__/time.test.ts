import { fmtDuration, getRange, pctChange, startOfDay } from "@/lib/time";

describe("time utils", () => {
  it("formats dwell durations", () => {
    expect(fmtDuration(8.5)).toBe("8m 30s");
    expect(fmtDuration(20)).toBe("20m");
    expect(fmtDuration(75)).toBe("1h 15m");
    expect(fmtDuration(0.5)).toBe("30s");
    expect(fmtDuration(null)).toBe("—");
  });

  it("computes percentage change and guards zero/missing", () => {
    expect(pctChange(110, 100)).toBeCloseTo(10);
    expect(pctChange(90, 100)).toBeCloseTo(-10);
    expect(pctChange(5, 0)).toBeNull();
    expect(pctChange(undefined, 10)).toBeNull();
  });

  it("finds local midnight in the site's timezone", () => {
    const now = Date.UTC(2026, 11, 17, 12, 0); // 17:30 IST
    expect(startOfDay("Asia/Kolkata", now)).toBe(Date.UTC(2026, 11, 16, 18, 30));
    expect(startOfDay("Asia/Dubai", now)).toBe(Date.UTC(2026, 11, 16, 20, 0));
  });

  it("builds comparison windows", () => {
    const now = Date.UTC(2026, 11, 17, 12, 0);
    const today = getRange("today", "UTC", now);
    expect(today.from).toBe(Date.UTC(2026, 11, 17));
    expect(today.to).toBe(now);
    expect(today.prevTo - today.prevFrom).toBe(today.to - today.from);
    const week = getRange("7d", "UTC", now);
    expect(week.from).toBe(Date.UTC(2026, 11, 11));
    expect(week.compareLabel).toBe("vs previous 7 days");
  });
});
