export const ORDER_STATUS: Record<string, string> = { open: "Aberto", preparing: "Em preparo", ready: "Pronto", served: "Servido", closed: "Fechado", cancelled: "Cancelado" };
export function restaurantPermissions(role: string | null | undefined) {
  return { manage: role === "owner" || role === "manager", operate: ["owner", "manager", "operator"].includes(role ?? ""), close: ["owner", "manager", "finance"].includes(role ?? "") };
}
export function orderTotal(items: { quantity: number; unit_price: number }[]) {
  return items.reduce((sum, item) => sum + Math.round(item.unit_price * 100) * item.quantity, 0) / 100;
}
export const restaurantMoney = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });