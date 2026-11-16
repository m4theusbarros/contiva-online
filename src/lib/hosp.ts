export type Res = { check_in: string; check_out: string; daily_rate: number; discount: number; fees: number; status: string };
const day = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
export function stayValid(r:{check_in:string;check_out:string;check_in_time:string;check_out_time:string}) { return `${r.check_out}T${r.check_out_time}` > `${r.check_in}T${r.check_in_time}`; }
export function stayOverlap(a:{check_in:string;check_out:string;check_in_time:string;check_out_time:string},b:{check_in:string;check_out:string;check_in_time:string;check_out_time:string}) {return `${a.check_in}T${a.check_in_time}`<`${b.check_out}T${b.check_out_time}`&&`${b.check_in}T${b.check_in_time}`<`${a.check_out}T${a.check_out_time}`;}
export const nights = (a: string, b: string) => Math.max(0, Math.round((day(b) - day(a)) / 864e5));
export const resTotal = (r: Res, charges = 0) => nights(r.check_in, r.check_out) * Number(r.daily_rate) - Number(r.discount) + Number(r.fees) + charges;
/** Paid = payments − refunds; balance = total − paid. */
export const resBalance = (total: number, pays: { kind: string; amount: number }[]) =>
  (Math.round(total * 100) - pays.reduce((s, p) => s + (p.kind === "refund" ? -1 : 1) * Math.round(Number(p.amount) * 100), 0)) / 100;
/** Original and reversal stay in the audit trail, not in operational totals. */
export function effectivePayments<T extends { id: string }>(payments: T[], corrections: { original_id: string; reversal_id: string }[]) {
  const retired = new Set(corrections.flatMap(c => [c.original_id, c.reversal_id]));
  return payments.filter(p => !retired.has(p.id));
}
/** Room-nights occupied in [from, to) ÷ (rooms × nights). Cancelled ignored. */
export function occupancy(rs: Res[], rooms: number, from: string, to: string) {
  const total = rooms * nights(from, to);
  if (!total) return 0;
  let used = 0;
  for (const r of rs) {
    if (r.status === "cancelled") continue;
    const a = r.check_in > from ? r.check_in : from, b = r.check_out < to ? r.check_out : to;
    used += nights(a, b);
  }
  return used / total;
}
export const overlaps = (a: { check_in: string; check_out: string }, b: { check_in: string; check_out: string }) =>
  a.check_in < b.check_out && b.check_in < a.check_out;
export const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
/** Generate the contractor's requested rooms without changing existing rooms. */
export function roomNumbers(quantity: number, existing: string[]) {
  if (!Number.isSafeInteger(quantity) || quantity < 1) throw new Error("Informe uma quantidade inteira maior que zero.");
  const taken = new Set(existing);
  const numbers: string[] = [];
  for (let n = 1; numbers.length < quantity; n++) if (!taken.has(String(n))) numbers.push(String(n));
  return numbers;
}
/** Only changed shared attributes propagate; identity and operational status never do. */
export function roomSharedChanges(before: Record<string, unknown>, after: Record<string, unknown>) {
  return Object.fromEntries(["category", "beds", "max_guests", "amenities", "base_rate", "notes"].filter(k => JSON.stringify(before[k]) !== JSON.stringify(after[k])).map(k => [k, after[k]]));
}
export function roomLabel(room: { name: string; number: string }) {
  const name = room.name.trim(), number = room.number.trim();
  return !number || name.split(/\s+/).at(-1) === number ? name : `${name} · nº ${number}`;
}
