import { effectivePayments, resBalance, resTotal, type Res } from "./hosp";
import type { FinancialEntry } from "./business-finance";
import { restaurantDay } from "./restaurant";

export type CashMovement = { id: string; date: string; description: string; direction: "in" | "out"; amount: number; state: "actual" | "pending"; source: string };
export type CashPayment = { id: string; reservation_id: string; kind: string; method: string; amount: number; fee: number; paid_at: string };
export type CashReservation = Res & { id: string };
export const cashDate = (iso: string) => iso.slice(0, 10);
const cents = (value: number | string) => Math.round(Number(value) * 100);
export function cashDayOffset(date: string, offset: number) {
  const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + offset); return d.toISOString().slice(0, 10);
}
export function cashMovements(entries: FinancialEntry[], hospitality?: {
  payments: CashPayment[]; corrections: { original_id: string; reversal_id: string }[];
  expenses: { id: string; description: string; category: string; amount: number; spent_on: string }[];
  reservations: CashReservation[]; charges: { reservation_id: string; amount: number }[];
}) {
  const movements: CashMovement[] = entries.filter(e => e.status === "pending" || (e.status === "settled" && e.settled_at)).map(e => ({
    id: `entry:${e.id}`, date: e.status === "settled" ? cashDate(e.settled_at ?? "") : e.due_on,
    description: e.description, direction: e.kind === "receivable" ? "in" : "out", amount: cents(e.amount) / 100,
    state: e.status === "settled" ? "actual" : "pending", source: "Contas",
  }));
  if (!hospitality) return movements;
  const payments = effectivePayments(hospitality.payments, hospitality.corrections);
  for (const p of payments) {
    movements.push({ id: `payment:${p.id}`, date: cashDate(p.paid_at), description: `${p.kind === "refund" ? "Estorno" : "Recebimento de hospedagem"} · ${p.method}`, direction: p.kind === "refund" ? "out" : "in", amount: cents(p.amount) / 100, state: "actual", source: "Hospedagem" });
    if (Number(p.fee) > 0) movements.push({ id: `fee:${p.id}`, date: cashDate(p.paid_at), description: `Taxa de pagamento · ${p.method}`, direction: "out", amount: cents(p.fee) / 100, state: "actual", source: "Taxas" });
  }
  for (const e of hospitality.expenses) movements.push({ id: `expense:${e.id}`, date: e.spent_on, description: `${e.category} · ${e.description}`, direction: "out", amount: cents(e.amount) / 100, state: "actual", source: "Despesas da hospedagem" });
  for (const r of hospitality.reservations.filter(r => r.status !== "cancelled")) {
    const extra = hospitality.charges.filter(c => c.reservation_id === r.id).reduce((s,c) => s + cents(c.amount), 0) / 100;
    const remaining = resBalance(resTotal(r, extra), payments.filter(p => p.reservation_id === r.id));
    if (remaining > 0) movements.push({ id: `reservation:${r.id}`, date: r.check_out, description: `Saldo da reserva #${r.id.slice(0,8)}`, direction: "in", amount: remaining, state: "pending", source: "Reserva · previsão na saída" });
  }
  return movements;
}
/** Closed restaurant orders are realized income on their closing date, read from original order rows. */
export function restaurantSales(orders: { id: string; status: string; created_at: string; closed_at?: string | null; customer?: string }[], items: { order_id: string; quantity: number; unit_price: number }[]): CashMovement[] {
  const totals = new Map<string, number>();
  for (const i of items) totals.set(i.order_id, (totals.get(i.order_id) ?? 0) + cents(i.unit_price) * Number(i.quantity));
  return orders.filter(o => o.status === "closed" && (totals.get(o.id) ?? 0) > 0).map(o => ({
    id: `sale:${o.id}`, date: restaurantDay(o.closed_at ?? o.created_at), description: `Venda #${o.id.slice(0, 8)}${o.customer ? ` · ${o.customer}` : ""}`,
    direction: "in", amount: (totals.get(o.id) ?? 0) / 100, state: "actual", source: "Vendas do restaurante",
  }));
}
export type DueAlert = { id: string; description: string; date: string; amount: number; direction: "in" | "out"; days: number };
/** Pending account rows overdue or due within `window` days, most urgent first. */
export function dueAlerts(movements: CashMovement[], today: string, window = 3): DueAlert[] {
  const t = Date.parse(`${today}T12:00:00Z`);
  return movements.filter(m => m.state === "pending" && m.source === "Contas")
    .map(m => ({ id: m.id, description: m.description, date: m.date, amount: m.amount, direction: m.direction, days: Math.round((Date.parse(`${m.date}T12:00:00Z`) - t) / 864e5) }))
    .filter(a => a.days <= window).sort((a, b) => a.days - b.days || b.amount - a.amount);
}
export function cashSum(movements: CashMovement[], direction: "in" | "out") {
  return movements.filter(m => m.direction === direction).reduce((s,m) => s + cents(m.amount), 0) / 100;
}
export function cashBalance(movements: CashMovement[]) { return (cents(cashSum(movements, "in")) - cents(cashSum(movements, "out"))) / 100; }
export function cashSummary(movements: CashMovement[], today: string, from: string, to: string) {
  const actual = movements.filter(m => m.state === "actual");
  const period = movements.filter(m => m.date >= from && m.date <= to);
  const pending = period.filter(m => m.state === "pending");
  const realized = period.filter(m => m.state === "actual");
  const start = cashBalance(actual.filter(m => m.date < from));
  return { start, today: cashBalance(actual.filter(m => m.date <= today)), daily: cashBalance(actual.filter(m => m.date === today)),
    actualIn: cashSum(realized,"in"), actualOut: cashSum(realized,"out"), pendingIn: cashSum(pending,"in"), pendingOut: cashSum(pending,"out"),
    end: (cents(start) + cents(cashBalance(realized))) / 100, overdue: movements.filter(m => m.state === "pending" && m.date < today) };
}
export function cashProjection(movements: CashMovement[], today: string, days: number) {
  let balance = cents(cashBalance(movements.filter(m => m.state === "actual" && m.date <= today)));
  return Array.from({ length: days }, (_,i) => {
    const date = cashDayOffset(today, i); const pending = movements.filter(m => m.state === "pending" && m.date === date);
    const incoming = cashSum(pending,"in"), outgoing = cashSum(pending,"out"); balance += cents(incoming) - cents(outgoing);
    return { date, incoming, outgoing, balance: balance / 100, movements: pending };
  });
}