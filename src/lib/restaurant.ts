export const ORDER_STATUS: Record<string, string> = { open: "Aberto", preparing: "Em preparo", ready: "Pronto", served: "Servido", closed: "Fechado", cancelled: "Cancelado" };
export function restaurantDay(value: string | Date = new Date()) {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value));
}
export function restaurantPermissions(role: string | null | undefined) {
  return { manage: role === "owner" || role === "manager", operate: ["owner", "manager", "operator"].includes(role ?? ""), close: ["owner", "manager", "finance"].includes(role ?? "") };
}
export function canEditRestaurantOrder(role: string | null | undefined, status: string) {
  const p = restaurantPermissions(role);
  return p.operate && (["open", "preparing"].includes(status) || (["served", "closed"].includes(status) && p.manage));
}
/** Only owner/manager may remove an order that was already closed. */
export function canRemoveClosedOrder(role: string | null | undefined, status: string) {
  return restaurantPermissions(role).manage && status === "closed";
}
export function orderTotal(items: { quantity: number; unit_price: number }[]) {
  return items.reduce((sum, item) => sum + Math.round(item.unit_price * 100) * item.quantity, 0) / 100;
}
export const restaurantMoney = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export function validWeight(weight: number) {
  return Number.isFinite(weight) && weight > 0 && weight <= 999 && Math.abs(weight * 1000 - Math.round(weight * 1000)) < 0.000001;
}
export function weightTotal(pricePerKg: number, weight: number) {
  return Math.round(Math.round(pricePerKg * 100) * Math.round(weight * 1000) / 1000) / 100;
}
export function itemAmountLabel(item: { quantity: number; weight_kg?: number | null }) {
  return item.weight_kg != null ? `${item.weight_kg.toLocaleString("pt-BR", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} kg` : String(item.quantity);
}

export function salesSummary(orders: { id: string; status: string; created_at: string; closed_at?: string | null; table_id: string | null }[], items: { order_id: string; name: string; quantity: number; unit_price: number }[], start: string, end: string) {
  const closed = orders.filter(o => o.status === "closed" && restaurantDay(o.closed_at ?? o.created_at) >= start && restaurantDay(o.closed_at ?? o.created_at) <= end);
  const ids = new Set(closed.map(o => o.id));
  const sold = items.filter(i => ids.has(i.order_id));
  const revenue = orderTotal(sold);
  const ranking = new Map<string, { name: string; quantity: number; cents: number }>();
  for (const item of sold) {
    const row = ranking.get(item.name) ?? { name: item.name, quantity: 0, cents: 0 };
    row.quantity += item.quantity; row.cents += Math.round(item.unit_price * 100) * item.quantity; ranking.set(item.name, row);
  }
  const ranked = [...ranking.values()].sort((a,b) => b.cents-a.cents);
  let cumulative = 0;
  return { revenue, orders: closed.length, ticket: closed.length ? revenue / closed.length : 0,
    channels: [{ name: "Salão", total: orderTotal(sold.filter(i => closed.some(o => o.id===i.order_id && o.table_id))) }, { name: "Balcão", total: orderTotal(sold.filter(i => closed.some(o => o.id===i.order_id && !o.table_id))) }],
    ranking: ranked.map((r,index) => { const before=cumulative; cumulative+=r.cents; return { ...r, total:r.cents/100, share:revenue ? r.cents/(revenue*100)*100 : 0, abc:index===0 || before/(revenue*100)<0.8 ? "A" : before/(revenue*100)<0.95 ? "B" : "C" }; }) };
}