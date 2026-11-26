import type { CashMovement } from "./business-cashflow";

const c = (n: number) => Math.round(Number(n) * 100);
/** Realized result for [from, to] (inclusive dates): by month and by source. Pending rows excluded. */
export function managementReport(movements: CashMovement[], from: string, to: string) {
  const rows = movements.filter(m => m.state === "actual" && m.date >= from && m.date <= to);
  const months: Record<string, { in: number; out: number }> = {};
  const sources: Record<string, { in: number; out: number }> = {};
  let tin = 0, tout = 0;
  for (const m of rows) {
    const v = c(m.amount), k = m.date.slice(0, 7);
    const mo = (months[k] ??= { in: 0, out: 0 }), so = (sources[m.source] ??= { in: 0, out: 0 });
    if (m.direction === "in") { mo.in += v; so.in += v; tin += v; } else { mo.out += v; so.out += v; tout += v; }
  }
  const fmt = (o: { in: number; out: number }) => ({ in: o.in / 100, out: o.out / 100, result: (o.in - o.out) / 100 });
  return {
    income: tin / 100, expenses: tout / 100, result: (tin - tout) / 100,
    margin: tin ? Math.round(((tin - tout) / tin) * 1000) / 10 : null,
    byMonth: Object.keys(months).sort().map(k => ({ month: k, ...fmt(months[k]!) })),
    bySource: Object.entries(sources).map(([source, o]) => ({ source, ...fmt(o) })).sort((a, b) => b.in + b.out - (a.in + a.out)),
    count: rows.length,
  };
}
