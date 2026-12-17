import { normalizeDemographics, normalizeOccupancy } from "@/lib/normalize";

const T = Date.UTC(2026, 11, 17, 10); // epoch-millis, as the API sends

describe("response normalizers", () => {
  it("reads occupancy buckets in several shapes and sorts by time", () => {
    const a = normalizeOccupancy({ buckets: [{ utc: T + 3_600_000, avg: 10.26 }, { utc: T, avg: 5 }] });
    expect(a).toEqual([{ t: T, value: 5 }, { t: T + 3_600_000, value: 10.3 }]);
    const b = normalizeOccupancy([{ hour: "2026-12-17T10:00:00Z", count: 7 }]);
    expect(b[0]).toEqual({ t: Date.parse("2026-12-17T10:00:00Z"), value: 7 });
    const c = normalizeOccupancy({ data: { series: [{ timestamp: 1_765_000_000, occupancy: "12" }] } });
    expect(c[0]).toEqual({ t: 1_765_000_000_000, value: 12 });
  });

  it("reads male/female counts flat or nested", () => {
    expect(normalizeDemographics({ buckets: [{ utc: T, maleCount: 3, femaleCount: 4 }] })).toEqual([{ t: T, male: 3, female: 4 }]);
    expect(normalizeDemographics([{ utc: T, gender: { male: 2, female: 5 } }])).toEqual([{ t: T, male: 2, female: 5 }]);
  });

  it("drops unusable rows and handles empty input", () => {
    expect(normalizeOccupancy({ buckets: [{ foo: "bar" }] })).toEqual([]);
    expect(normalizeOccupancy(null)).toEqual([]);
    expect(normalizeDemographics({})).toEqual([]);
  });
});
