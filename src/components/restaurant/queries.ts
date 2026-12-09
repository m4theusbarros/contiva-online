import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const read = async <T,>(fetch: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) => {
  const all: T[] = [];
  for (let start = 0; ; start += 500) { const r = await fetch(start, start + 499); if (r.error) throw r.error; all.push(...r.data ?? []); if ((r.data?.length ?? 0) < 500) return all; }
};
/** Orders with their automatic timestamps and the cost snapshots, paginated under the caller's access rules. */
export const indicatorsOptions = (org: string, costVisible: boolean) => queryOptions({ queryKey: ["restaurant-indicators", org, costVisible], queryFn: async () => {
  const [orders, costs] = await Promise.all([
    read((a, b) => supabase.from("rest_orders").select("id,status,created_at,closed_at,preparing_at,ready_at,served_at").eq("org_id", org).order("id").range(a, b)),
    costVisible ? read((a, b) => supabase.from("rest_sale_costs").select("at,cost,revenue,covered").eq("org_id", org).order("id").range(a, b)) : Promise.resolve([]),
  ]);
  return { orders, costs };
} });
export const performanceOptions = (org: string, role: string | null, costVisible: boolean) => queryOptions({ queryKey: ["restaurant-performance", org, role], queryFn: async () => {
  const [orders, items, costs, menu] = await Promise.all([
    read((a, b) => supabase.from("rest_orders").select("id,status,created_at,closed_at").eq("org_id", org).order("id").range(a, b)),
    read((a, b) => supabase.from("rest_order_items").select("id,order_id,menu_item_id,name,quantity,unit_price").eq("org_id", org).order("id").range(a, b)),
    costVisible ? read((a, b) => supabase.from("rest_sale_costs").select("order_item_id,cost,revenue,covered").eq("org_id", org).order("id").range(a, b)) : Promise.resolve([]),
    read((a, b) => supabase.from("rest_menu_items").select("id,category").eq("org_id", org).order("id").range(a, b)),
  ]);
  return { orders, items, costs, categories: new Map(menu.map(m => [m.id, m.category])) };
} });
