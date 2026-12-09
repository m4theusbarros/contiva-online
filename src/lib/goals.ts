export type GoalMetric = "revenue" | "profit" | "expenses" | "orders" | "ticket" | "occupancy" | "adr" | "revpar";
export type GoalStatus = "reached" | "running" | "missed" | "scheduled";
type Meta = { label: string; unit: "money" | "count" | "percent"; cumulative: boolean; lowerIsBetter: boolean };
/** Cumulative metrics add up over the period; the others are averages or rates of the period so far. */
export const GOAL_METRICS: Record<GoalMetric, Meta> = {
  revenue: { label: "Faturamento", unit: "money", cumulative: true, lowerIsBetter: false },
  profit: { label: "Lucro", unit: "money", cumulative: true, lowerIsBetter: false },
  expenses: { label: "Redução de despesas (teto)", unit: "money", cumulative: true, lowerIsBetter: true },
  orders: { label: "Quantidade de pedidos", unit: "count", cumulative: true, lowerIsBetter: false },
  ticket: { label: "Ticket médio", unit: "money", cumulative: false, lowerIsBetter: false },
  occupancy: { label: "Taxa de ocupação", unit: "percent", cumulative: false, lowerIsBetter: false },
  adr: { label: "Diária média", unit: "money", cumulative: false, lowerIsBetter: false },
  revpar: { label: "Receita por quarto disponível", unit: "money", cumulative: false, lowerIsBetter: false },
};
export const SERVICE_METRICS: Record<"restaurant" | "hospitality", GoalMetric[]> = {
  restaurant: ["revenue", "profit", "expenses", "orders", "ticket"],
  hospitality: ["revenue", "profit", "expenses", "occupancy", "adr", "revpar"],
};
export const GOAL_STATUS: Record<GoalStatus, string> = { reached: "Atingida", running: "Em andamento", missed: "Não atingida", scheduled: "Ainda não começou" };

const day = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const span = (a: string, b: string) => Math.round((day(b) - day(a)) / 864e5) + 1;
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Progress of one goal from the real result so far. `actual` is the metric measured from the start date up to today (or the end date). */
export function goalProgress(goal: { metric: GoalMetric; target: number; starts_on: string; ends_on: string }, actual: number, today: string) {
  const meta = GOAL_METRICS[goal.metric], target = Number(goal.target);
  const started = today >= goal.starts_on, ended = today > goal.ends_on;
  const totalDays = span(goal.starts_on, goal.ends_on);
  const elapsedDays = !started ? 0 : ended ? totalDays : span(goal.starts_on, today);
  const remainingDays = ended ? 0 : !started ? totalDays : span(today, goal.ends_on);
  const reached = meta.lowerIsBetter ? actual <= target : actual >= target;
  const status: GoalStatus = !started ? "scheduled"
    : meta.lowerIsBetter ? (actual > target ? "missed" : ended ? "reached" : "running")
    : reached ? "reached" : ended ? "missed" : "running";
  const remaining = r2(meta.lowerIsBetter ? target - actual : Math.max(0, target - actual));
  const projection = !started ? null : !meta.cumulative || ended ? r2(actual) : r2(actual / elapsedDays * totalDays);
  return {
    status, percent: target > 0 ? Math.round(actual / target * 1000) / 10 : 0, remaining, projection,
    projectedToReach: projection === null ? null : meta.lowerIsBetter ? projection <= target : projection >= target,
    totalDays, elapsedDays, remainingDays,
    /** What must still be added per remaining day (today included) to reach a cumulative goal. */
    perDay: meta.cumulative && !meta.lowerIsBetter && started && !ended && remaining > 0 ? r2(remaining / remainingDays) : null,
  };
}
