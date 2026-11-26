import { nights, type Res } from "@/lib/hosp";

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
