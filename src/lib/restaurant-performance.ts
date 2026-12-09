import type { Database } from "@/integrations/supabase/types";
import { restaurantDay } from "./restaurant";

export type SalesOrder = Pick<Database["public"]["Tables"]["rest_orders"]["Row"], "id" | "status" | "created_at" | "closed_at">;
export type SalesItem = Pick<Database["public"]["Tables"]["rest_order_items"]["Row"], "id" | "order_id" | "menu_item_id" | "name" | "quantity" | "unit_price">;
export type SaleCost = Pick<Database["public"]["Tables"]["rest_sale_costs"]["Row"], "order_item_id" | "cost" | "revenue" | "covered">;
export type Purchase = Pick<Database["public"]["Tables"]["rest_stock_moves"]["Row"], "id" | "at" | "kind" | "ingredient_id" | "supplier_id" | "quantity" | "unit_cost" | "notes">;
export const restaurantCostVisible = (role: string | null) => ["owner", "manager", "finance", "viewer"].includes(role ?? "");
export const purchaseTotal = (row: Pick<Purchase, "quantity" | "unit_cost">) => Math.round(row.quantity * row.unit_cost * 100) / 100;

export function purchaseSummary(moves: Purchase[], start: string, end: string, supplier = "") {
  const rows = moves.filter(m => m.kind === "purchase" && m.at.slice(0, 10) >= start && m.at.slice(0, 10) <= end && (!supplier || m.supplier_id === supplier));
  return { rows, total: rows.reduce((sum, row) => sum + Math.round(purchaseTotal(row) * 100), 0) / 100, suppliers: new Set(rows.map(r => r.supplier_id).filter(id => id !== null)).size };
}

export function productPerformance(orders: SalesOrder[], items: SalesItem[], costs: SaleCost[], start: string, end: string) {
  const closed = orders.filter(o => o.status === "closed" && restaurantDay(o.closed_at ?? o.created_at) >= start && restaurantDay(o.closed_at ?? o.created_at) <= end);
  const ids = new Set(closed.map(o => o.id));
  const sold = items.filter(i => ids.has(i.order_id));
  const snapshots = new Map(costs.map(c => [c.order_item_id, c]));
  const grouped = new Map<string, { id: string; name: string; quantity: number; revenue: number; cost: number; coveredRevenue: number; coveredQuantity: number; items: SalesItem[] }>();
  for (const item of sold) {
    const id = item.menu_item_id ?? `deleted:${item.id}`;
    const row = grouped.get(id) ?? { id, name: item.name, quantity: 0, revenue: 0, cost: 0, coveredRevenue: 0, coveredQuantity: 0, items: [] };
    row.quantity += item.quantity;
    row.revenue += Math.round(item.unit_price * 100) * item.quantity;
    row.items.push(item);
    const snapshot = snapshots.get(item.id);
    if (snapshot?.covered) {
      row.cost += Math.round(snapshot.cost * 100);
      row.coveredRevenue += Math.round(snapshot.revenue * 100);
      row.coveredQuantity += item.quantity;
    }
    grouped.set(id, row);
  }
  const products = [...grouped.values()].map(row => ({ ...row, revenue: row.revenue / 100, cost: row.cost / 100, coveredRevenue: row.coveredRevenue / 100,
    complete: row.coveredQuantity === row.quantity,
    margin: row.coveredQuantity === row.quantity ? (row.coveredRevenue - row.cost) / 100 : null,
    marginPercent: row.coveredQuantity === row.quantity && row.coveredRevenue > 0 ? (row.coveredRevenue - row.cost) / row.coveredRevenue * 100 : null,
  })).sort((a, b) => b.revenue - a.revenue);
  const sum = (key: "revenue" | "cost" | "coveredRevenue") => products.reduce((total, row) => total + Math.round(row[key] * 100), 0) / 100;
  const revenue = sum("revenue"), cost = sum("cost"), coveredRevenue = sum("coveredRevenue");
  const quantity = products.reduce((s, r) => s + r.quantity, 0), coveredQuantity = products.reduce((s, r) => s + r.coveredQuantity, 0);
  return { closed, products, revenue, cost, coveredRevenue, quantity, coveredQuantity, ticket: closed.length ? revenue / closed.length : 0,
    margin: Math.round((coveredRevenue - cost) * 100) / 100, marginPercent: coveredRevenue > 0 ? (coveredRevenue - cost) / coveredRevenue * 100 : null };
}