import type { CashMovement } from "./business-cashflow";
import { monthWindow, valueChange } from "./business-dashboard";

/** A sale (restaurant order) or a reservation (lodging): the unit counted and used for the average ticket. */
export type TrendEvent = { date: string; amount: number };
const c = (n: number) => Math.round(Number(n) * 100);

export const shiftMonth = (month: string, n: number) => { const d = new Date(`${month}-01T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
export const monthEnd = (month: string) => { const d = new Date(`${month}-01T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() + 1, 0); return d.toISOString().slice(0, 10); };

/** Realized totals for [from, to] inclusive. Pending rows never count. */
export function periodTotals(movements: CashMovement[], events: TrendEvent[], from: string, to: string) {
  let revenue = 0, expenses = 0;
  for (const m of movements) if (m.state === "actual" && m.date >= from && m.date <= to) { if (m.direction === "in") revenue += c(m.amount); else expenses += c(m.amount); }
  const ev = events.filter(e => e.date >= from && e.date <= to);
  const sold = ev.reduce((s, e) => s + c(e.amount), 0);
  return { revenue: revenue / 100, expenses: expenses / 100, result: (revenue - expenses) / 100, count: ev.length, ticket: ev.length ? Math.round(sold / ev.length) / 100 : 0 };
}

/** First month with any realized record; months before it have no history and must not read as zero. */
export function firstMonth(movements: CashMovement[], events: TrendEvent[]) {
  let first: string | null = null;
  for (const d of [...movements.filter(m => m.state === "actual").map(m => m.date), ...events.map(e => e.date)]) if (first === null || d < first) first = d;
  return first === null ? null : first.slice(0, 7);
}

/** Selected month against the previous one, cut at the same elapsed day while the month is running. */
export function monthComparison(movements: CashMovement[], events: TrendEvent[], month: string, today: string) {
  const window = monthWindow(month, today);
  return { window, current: periodTotals(movements, events, window.start, window.cutoff), previous: periodTotals(movements, events, window.previousStart, window.previousCutoff) };
}

export function monthlySeries(movements: CashMovement[], events: TrendEvent[], fromMonth: string, toMonth: string, today: string) {
  const first = firstMonth(movements, events), cur = today.slice(0, 7);
  const rows: { month: string; known: boolean; partial: boolean; revenue: number; expenses: number; result: number; count: number; ticket: number; change: number | null }[] = [];
  for (let month = fromMonth; month <= toMonth && rows.length < 120; month = shiftMonth(month, 1)) {
    const known = first !== null && month >= first && month <= cur;
    const totals = periodTotals(movements, events, `${month}-01`, month === cur ? today : monthEnd(month));
    const previous = rows.at(-1);
    rows.push({ month, known, partial: month === cur, ...totals, change: known && previous?.known ? valueChange(totals.revenue, previous.revenue).percent : null });
  }
  const closed = rows.filter(r => r.known && !r.partial);
  const by = (pick: (a: number, b: number) => boolean) => closed.reduce<typeof closed[number] | null>((best, r) => best === null || pick(r.revenue, best.revenue) ? r : best, null);
  const mean = (list: typeof closed) => list.length ? list.reduce((s, r) => s + c(r.revenue), 0) / list.length / 100 : 0;
  const half = Math.floor(closed.length / 2);
  const early = mean(closed.slice(0, half)), late = mean(closed.slice(closed.length - half));
  const trend: "up" | "down" | "flat" | null = closed.length < 2 ? null : early === 0 ? (late > 0 ? "up" : "flat") : (late - early) / early > 0.05 ? "up" : (late - early) / early < -0.05 ? "down" : "flat";
  return { rows, closedMonths: closed.length, best: by((a, b) => a > b), worst: by((a, b) => a < b), average: Math.round(mean(closed) * 100) / 100, trend };
}

export function yearsAvailable(movements: CashMovement[], events: TrendEvent[], today: string) {
  const first = firstMonth(movements, events), cur = Number(today.slice(0, 4));
  const start = first === null ? cur : Number(first.slice(0, 4));
  return Array.from({ length: cur - start + 1 }, (_, i) => start + i);
}

/** Totals per year; the running year is flagged and its growth compares the same elapsed period of the year before. */
export function yearlySeries(movements: CashMovement[], events: TrendEvent[], today: string) {
  const cur = Number(today.slice(0, 4)), years = yearsAvailable(movements, events, today);
  const rows = years.map((year, i) => {
    const partial = year === cur, end = partial ? today : `${year}-12-31`;
    const totals = periodTotals(movements, events, `${year}-01-01`, end);
    const before = i > 0 ? periodTotals(movements, events, `${year - 1}-01-01`, `${year - 1}-${end.slice(5)}`) : null;
    return { year, partial, ...totals, change: before ? valueChange(totals.revenue, before.revenue).percent : null };
  });
  const closed = rows.filter(r => !r.partial);
  return { rows, best: rows.reduce<typeof rows[number] | null>((b, r) => b === null || r.revenue > b.revenue ? r : b, null),
    average: closed.length ? Math.round(closed.reduce((s, r) => s + c(r.revenue), 0) / closed.length) / 100 : null };
}

/** Two years over equivalent periods: when either is still running, both stop at today's day and month. */
export function yearComparison(movements: CashMovement[], events: TrendEvent[], a: number, b: number, today: string) {
  const cur = Number(today.slice(0, 4)), partial = a === cur || b === cur, until = partial ? today.slice(5) : "12-31";
  const totals = (y: number) => periodTotals(movements, events, `${y}-01-01`, `${y}-${until}`);
  const months = Array.from({ length: Number(until.slice(0, 2)) }, (_, i) => {
    const mm = String(i + 1).padStart(2, "0"), last = i + 1 === Number(until.slice(0, 2));
    const rev = (y: number) => periodTotals(movements, events, `${y}-${mm}-01`, last ? `${y}-${until}` : monthEnd(`${y}-${mm}`)).revenue;
    return { month: i + 1, a: rev(a), b: rev(b) };
  });
  return { partial, until, a: totals(a), b: totals(b), months };
}
