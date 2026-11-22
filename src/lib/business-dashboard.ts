import { cashBalance, cashDayOffset, cashSum, type CashMovement } from "./business-cashflow";

export function monthWindow(month: string, today: string) {
  const start = `${month}-01`;
  const next = new Date(`${start}T12:00:00Z`);
  next.setUTCMonth(next.getUTCMonth() + 1);
  const end = cashDayOffset(next.toISOString().slice(0, 10), -1);
  const previousEnd = cashDayOffset(start, -1);
  const previousStart = `${previousEnd.slice(0, 7)}-01`;
  const cutoff = month === today.slice(0, 7) ? today : end;
  const partial = cutoff !== end;
  const previousCutoff = partial
    ? `${previousEnd.slice(0, 7)}-${String(Math.min(Number(cutoff.slice(8)), Number(previousEnd.slice(8)))).padStart(2, "0")}`
    : previousEnd;
  return { start, end, cutoff, previousStart, previousCutoff, partial };
}

export function valueChange(current: number, previous: number) {
  const delta = Math.round((current - previous) * 100) / 100;
  return { delta, percent: previous === 0 ? null : Math.round(delta / Math.abs(previous) * 1000) / 10 };
}

export function financialDashboard(movements: CashMovement[], month: string, today: string) {
  const window = monthWindow(month, today);
  const actual = movements.filter(m => m.state === "actual");
  const rows = actual.filter(m => m.date >= window.start && m.date <= window.cutoff);
  const previousRows = actual.filter(m => m.date >= window.previousStart && m.date <= window.previousCutoff);
  const pending = movements.filter(m => m.state === "pending" && m.date >= window.start && m.date <= window.end);
  const totals = (items: CashMovement[]) => ({ incoming: cashSum(items, "in"), outgoing: cashSum(items, "out"), net: cashBalance(items) });
  let running = 0;
  const days = Array.from({ length: Number(window.cutoff.slice(8)) }, (_, i) => {
    const date = cashDayOffset(window.start, i);
    const daily = rows.filter(m => m.date === date);
    const result = totals(daily);
    running += Math.round(result.net * 100);
    return { date, day: i + 1, ...result, cumulative: running / 100 };
  });
  return { window, rows, previousRows, pending, current: totals(rows), previous: totals(previousRows), planned: totals(pending), days };
}