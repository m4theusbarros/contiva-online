import { describe, expect, it } from "vitest";
import { expenseSplit, lodgingKpis, maintenanceStats } from "./hosp-performance";

const r = (room_id: string, check_in: string, check_out: string, daily_rate: number, status = "booked") => ({ room_id, check_in, check_out, daily_rate, discount: 0, fees: 0, status });

describe("lodgingKpis", () => {
  it("computes occupancy, ADR and RevPAR clipped to the period, ignoring cancelled", () => {
    const k = lodgingKpis([r("a", "2026-11-01", "2026-11-04", 200), r("b", "2026-11-09", "2026-11-12", 100), r("a", "2026-11-05", "2026-11-07", 999, "cancelled")], 2, "2026-11-01", "2026-11-11");
    expect(k.nightsSold).toBe(5);
    expect(k.available).toBe(20);
    expect(k.occupancy).toBe(0.25);
    expect(k.roomRevenue).toBe(800);
    expect(k.adr).toBe(160);
    expect(k.revpar).toBe(40);
  });
  it("returns zeros without sales", () => expect(lodgingKpis([], 3, "2026-11-01", "2026-11-02").adr).toBe(0));
});

it("splits expenses into fixed, variable and unclassified in cents", () => {
  expect(expenseSplit([{ amount: 0.1, expense_type: "fixed" }, { amount: 0.2, expense_type: "fixed" }, { amount: 5, expense_type: "variable" }, { amount: 1 }])).toEqual({ fixed: 0.3, variable: 5, unclassified: 1, total: 6.3 });
});

it("counts maintenance only and averages resolution hours", () => {
  const s = maintenanceStats([
    { room_id: "a", kind: "maintenance", status: "done", opened_at: "2026-11-02T10:00:00Z", closed_at: "2026-11-02T14:00:00Z" },
    { room_id: "a", kind: "maintenance", status: "open", opened_at: "2026-11-03T10:00:00Z", closed_at: null },
    { room_id: "b", kind: "cleaning", status: "done", opened_at: "2026-11-02T10:00:00Z", closed_at: "2026-11-02T11:00:00Z" },
  ], "2026-11-01", "2026-12-01");
  expect(s).toEqual({ open: 1, inProgress: 0, done: 1, avgHours: 4, byRoom: { a: 2 } });
});
