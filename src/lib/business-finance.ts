export type FinancialEntry = { id: string; kind: string; status: string; amount: number | string; description: string; due_on: string; settled_at: string | null; method: string };
export function businessExpenses(entries: FinancialEntry[]) {
  return entries.filter(e => e.kind === "payable" && e.status === "settled" && e.settled_at).map(e => ({ id: e.id, category: "Contas pagas", description: e.description, amount: Number(e.amount), spent_on: e.settled_at?.slice(0,10) ?? "", method: e.method }));
}
export function pendingExpenses(entries: FinancialEntry[], from: string, to: string) {
  return entries.filter(e => e.kind === "payable" && e.status === "pending" && e.due_on >= from && e.due_on <= to);
}