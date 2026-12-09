import { nights, type Res } from "./hosp";

const c = (n: number) => Math.round(Number(n) * 100);
const clip = (r: { check_in: string; check_out: string }, from: string, to: string) =>
  nights(r.check_in > from ? r.check_in : from, r.check_out < to ? r.check_out : to);

/** Lodging KPIs for nights in [from, to). Revenue = daily rate × nights in period (no extras). */
export function lodgingKpis(rs: (Res & { room_id: string })[], rooms: number, from: string, to: string) {
  let sold = 0, revenue = 0;
  for (const r of rs) {
    if (r.status === "cancelled") continue;
    const n = clip(r, from, to);
    sold += n; revenue += n * c(r.daily_rate);
  }
  const available = rooms * nights(from, to);
  return {
    nightsSold: sold,
    available,
    occupancy: available ? sold / available : 0,
    roomRevenue: revenue / 100,
    adr: sold ? Math.round(revenue / sold) / 100 : 0,
    revpar: available ? Math.round(revenue / available) / 100 : 0,
  };
}

export function expenseSplit(exps: { amount: number; expense_type?: string | null }[]) {
  const t = { fixed: 0, variable: 0, unclassified: 0 };
  for (const e of exps) {
    const k = e.expense_type === "fixed" || e.expense_type === "variable" ? e.expense_type : "unclassified";
    t[k] += c(e.amount);
  }
  return { fixed: t.fixed / 100, variable: t.variable / 100, unclassified: t.unclassified / 100, total: (t.fixed + t.variable + t.unclassified) / 100 };
}

type Task = { room_id: string; kind: string; status: string; opened_at: string; closed_at: string | null };
/** Maintenance only; "done in period" uses closed date, average in hours. */
export function maintenanceStats(tasks: Task[], from: string, to: string) {
  const m = tasks.filter(t => t.kind === "maintenance");
  const done = m.filter(t => t.status === "done" && t.closed_at && t.closed_at.slice(0, 10) >= from && t.closed_at.slice(0, 10) < to);
  const hours = done.map(t => (Date.parse(t.closed_at!) - Date.parse(t.opened_at)) / 36e5);
  const byRoom: Record<string, number> = {};
  for (const t of m) if (t.opened_at.slice(0, 10) >= from && t.opened_at.slice(0, 10) < to) byRoom[t.room_id] = (byRoom[t.room_id] ?? 0) + 1;
  return {
    open: m.filter(t => t.status === "open").length,
    inProgress: m.filter(t => t.status === "in_progress").length,
    done: done.length,
    avgHours: hours.length ? Math.round((hours.reduce((s, h) => s + h, 0) / hours.length) * 10) / 10 : null,
    byRoom,
  };
}

const mShift = (month: string, n: number) => { const d = new Date(`${month}-01T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
type Stay = Res & { room_id: string };
/** Lodging KPIs per calendar month. Months before the first stay have no history; the running month already counts its booked nights. */
export function lodgingByMonth(rs: Stay[], rooms: number, fromMonth: string, toMonth: string, today: string) {
  const live = rs.filter(r => r.status !== "cancelled");
  const first = live.reduce<string | null>((f, r) => f === null || r.check_in < f ? r.check_in : f, null)?.slice(0, 7) ?? null;
  const cur = today.slice(0, 7), rows = [];
  for (let month = fromMonth; month <= toMonth && rows.length < 120; month = mShift(month, 1))
    rows.push({ month, known: first !== null && month >= first, partial: month === cur, future: month > cur, ...lodgingKpis(rs, rooms, `${month}-01`, `${mShift(month, 1)}-01`) });
  return rows;
}
/** Same slice of two years; when either is the running year both stop at today (exclusive of tomorrow). */
export function lodgingYearComparison(rs: Stay[], rooms: number, a: number, b: number, today: string) {
  const cur = Number(today.slice(0, 4)), partial = a === cur || b === cur;
  const end = (y: number) => { if (!partial) return `${y + 1}-01-01`; const d = new Date(`${y}-${today.slice(5)}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
  return { partial, until: today.slice(5), a: lodgingKpis(rs, rooms, `${a}-01-01`, end(a)), b: lodgingKpis(rs, rooms, `${b}-01-01`, end(b)) };
}
