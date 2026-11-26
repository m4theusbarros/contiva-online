import { expect, it } from "vitest";
import { managementReport } from "./management-report";
import type { CashMovement } from "./business-cashflow";

const m = (date: string, direction: "in" | "out", amount: number, state: "actual" | "pending" = "actual", source = "Contas"): CashMovement => ({ id: date + amount, date, description: "", direction, amount, state, source });

it("computes the realized result by month and source, excluding pending and out-of-period rows", () => {
  const r = managementReport([m("2026-10-05", "in", 100.1), m("2026-10-20", "out", 0.3, "actual", "Taxas"), m("2026-11-02", "in", 50), m("2026-11-03", "out", 999, "pending"), m("2026-12-01", "in", 7)], "2026-10-01", "2026-11-30");
  expect(r.income).toBe(150.1);
  expect(r.expenses).toBe(0.3);
  expect(r.result).toBe(149.8);
  expect(r.byMonth).toEqual([{ month: "2026-10", in: 100.1, out: 0.3, result: 99.8 }, { month: "2026-11", in: 50, out: 0, result: 50 }]);
  expect(r.count).toBe(3);
});
it("has no margin without income", () => expect(managementReport([m("2026-11-01", "out", 10)], "2026-11-01", "2026-11-30").margin).toBeNull());
