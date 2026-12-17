export type Zone = { zoneId: string; name: string; securityLevel?: "high" | "medium" | "low" };
export type Site = { siteId: string; name: string; timezone?: string; country?: string; city?: string; zones?: Zone[] };

export type RangeBody = { siteId: string; fromUtc: number; toUtc: number };

export type FootfallRes = { siteId: string; fromUtc: number; toUtc: number; footfall: number };
export type DwellRes = { siteId: string; fromUtc: number; toUtc: number; avgDwellMinutes: number; dwellRecords: number };

export type EntryRecord = {
  personId: string;
  personName: string;
  gender?: string | null;
  zoneId?: string;
  zoneName?: string;
  severity?: string;
  entryUtc: number;
  entryLocal?: string;
  exitUtc: number | null;
  exitLocal?: string | null;
  dwellMinutes: number | null;
};
export type EntriesRes = {
  siteId: string;
  totalRecords: number;
  totalPages: number;
  pageNumber: number;
  pageSize: number;
  records: EntryRecord[];
};

export type OccupancyPoint = { t: number; value: number };
export type DemoPoint = { t: number; male: number; female: number };

export type AlertEvent = {
  id: string;
  receivedAt: number;
  action: "entry" | "exit" | string;
  zoneId?: string;
  zoneName?: string;
  siteId?: string;
  severity: "high" | "medium" | "low" | string;
  personName?: string;
  raw: Record<string, unknown>;
};
