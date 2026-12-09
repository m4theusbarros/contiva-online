import { restaurantDay } from "./restaurant";
import { recipeLineCost } from "./inventory";

type Product = { id: string; name: string; quantity: number; revenue: number; margin: number | null; marginPercent: number | null };
const median = (values: number[]) => { const s = [...values].sort((a, b) => a - b), m = Math.floor(s.length / 2); return s.length === 0 ? 0 : s.length % 2 ? s[m] ?? 0 : ((s[m - 1] ?? 0) + (s[m] ?? 0)) / 2; };

/** Automatic rankings from sold products. Margin lists only use products whose every sale has a recorded cost. */
export function classifyProducts<T extends Product>(products: T[], top = 5) {
  const total = products.reduce((s, p) => s + p.revenue, 0);
  const withMargin = products.filter(p => p.margin !== null && p.marginPercent !== null);
  const qMedian = median(products.map(p => p.quantity)), mMedian = median(withMargin.map(p => p.marginPercent ?? 0));
  const evenShare = products.length ? 1 / products.length : 0;
  return {
    bestSellers: [...products].sort((a, b) => b.quantity - a.quantity).slice(0, top),
    mostProfitable: [...withMargin].sort((a, b) => (b.margin ?? 0) - (a.margin ?? 0)).slice(0, top),
    highestMargin: [...withMargin].sort((a, b) => (b.marginPercent ?? 0) - (a.marginPercent ?? 0)).slice(0, top),
    lowestMargin: [...withMargin].sort((a, b) => (a.marginPercent ?? 0) - (b.marginPercent ?? 0)).slice(0, top),
    highSalesLowProfit: withMargin.length < 2 ? [] : withMargin.filter(p => p.quantity > qMedian && (p.marginPercent ?? 0) < mMedian).sort((a, b) => b.quantity - a.quantity).slice(0, top),
    lowPerformance: products.length < 2 || total <= 0 ? [] : products.filter(p => p.quantity < qMedian && p.revenue / total < evenShare / 2).sort((a, b) => a.revenue - b.revenue).slice(0, top),
  };
}

export type TimedOrder = { status: string; created_at: string; closed_at: string | null; preparing_at: string | null; ready_at: string | null; served_at: string | null };
const minutes = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 60000;
const avg = (values: number[]) => values.length ? Math.round(values.reduce((s, v) => s + v, 0) / values.length * 10) / 10 : null;
/** Service = creation until served (or closed when never marked served); preparation = sent to kitchen until ready. Cancelled orders are ignored. */
export function serviceTimes(orders: TimedOrder[], from: string, to: string, now: string, lateAfterMinutes: number) {
  const inPeriod = orders.filter(o => o.status !== "cancelled" && restaurantDay(o.created_at) >= from && restaurantDay(o.created_at) <= to);
  const service = inPeriod.flatMap(o => { const end = o.served_at ?? (o.status === "closed" ? o.closed_at : null); return end ? [minutes(o.created_at, end)] : []; }).filter(v => v >= 0);
  const prep = inPeriod.flatMap(o => o.preparing_at && o.ready_at ? [minutes(o.preparing_at, o.ready_at)] : []).filter(v => v >= 0);
  const active = orders.filter(o => !["closed", "cancelled"].includes(o.status));
  const late = active.filter(o => ["open", "preparing", "ready"].includes(o.status) && minutes(o.created_at, now) > lateAfterMinutes);
  return { orders: inPeriod.length, service: avg(service), serviceCount: service.length, preparation: avg(prep), preparationCount: prep.length, active: active.length, late: late.length };
}

type CostRow = { at: string; covered: boolean; cost: number; revenue: number };
/** Recorded CMV per month from the cost snapshots taken when each order closed. Sales without a snapshot are counted apart, never as zero cost. */
export function cmvByMonth(costs: CostRow[]) {
  const map = new Map<string, { cost: number; revenue: number; uncoveredRevenue: number; missing: number }>();
  for (const row of costs) {
    const key = restaurantDay(row.at).slice(0, 7), m = map.get(key) ?? { cost: 0, revenue: 0, uncoveredRevenue: 0, missing: 0 };
    if (row.covered) { m.cost += Math.round(row.cost * 100); m.revenue += Math.round(row.revenue * 100); } else { m.missing += 1; m.uncoveredRevenue += Math.round(row.revenue * 100); }
    map.set(key, m);
  }
  return [...map].sort(([a], [b]) => a.localeCompare(b)).map(([month, m]) => ({ month, cost: m.cost / 100, revenue: m.revenue / 100, uncoveredRevenue: m.uncoveredRevenue / 100, missing: m.missing, percent: m.revenue ? Math.round(m.cost / m.revenue * 1000) / 10 : null }));
}
export function cmvPeriod(costs: CostRow[], from: string, to: string) {
  const rows = costs.filter(r => restaurantDay(r.at) >= from && restaurantDay(r.at) <= to), covered = rows.filter(r => r.covered);
  const cost = covered.reduce((s, r) => s + Math.round(r.cost * 100), 0), revenue = covered.reduce((s, r) => s + Math.round(r.revenue * 100), 0);
  const all = rows.reduce((s, r) => s + Math.round(r.revenue * 100), 0);
  return { cost: cost / 100, coveredRevenue: revenue / 100, revenue: all / 100, missing: rows.length - covered.length,
    percent: revenue ? Math.round(cost / revenue * 1000) / 10 : null, percentOfAll: all ? Math.round(cost / all * 1000) / 10 : null };
}

/** Current cost of one unit of a menu item from its technical sheet; null without a sheet. */
export function sheetUnitCost(menuItemId: string, recipes: { id: string; menu_item_id: string; yield_quantity: number }[], lines: { recipe_id: string; ingredient_id: string; quantity: number; unit?: string | null }[], ingredients: { id: string; unit: string; average_cost: number }[]) {
  const recipe = recipes.find(r => r.menu_item_id === menuItemId);
  if (!recipe || !(Number(recipe.yield_quantity) > 0)) return null;
  const own = lines.filter(l => l.recipe_id === recipe.id);
  if (!own.length) return null;
  return Math.round(own.reduce((s, l) => s + recipeLineCost(l, ingredients.find(i => i.id === l.ingredient_id)), 0) / Number(recipe.yield_quantity) * 100) / 100;
}
