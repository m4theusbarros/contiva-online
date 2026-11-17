export const PAYMENT_METHODS = ["Dinheiro", "Pix", "Cartão de crédito", "Cartão de débito", "Transferência"];
export const EXPENSE_CATEGORIES = ["Água", "Energia elétrica", "Internet e telefonia", "Aluguel", "Salários e encargos", "Pró-labore", "Fornecedores", "Compras de mercadorias", "Alimentos e bebidas", "Produtos de limpeza", "Materiais de consumo", "Manutenção e reparos", "Equipamentos e utensílios", "Impostos e tributos", "Taxas bancárias e de cartão", "Marketing e publicidade", "Sistemas e assinaturas", "Transporte e combustível", "Lavanderia", "Amenities", "Comissões de plataformas de reservas", "Alimentação e café da manhã", "Outras despesas"];
export const REVENUE_CATEGORIES = ["Vendas", "Hospedagem", "Serviços adicionais", "Eventos", "Outras receitas"];
export const EXPENSE_TYPES: Record<string, string> = { unclassified: "Não classificada", fixed: "Fixa", variable: "Variável" };
export type FinancialEntry = { id: string; kind: string; status: string; amount: number | string; description: string; due_on: string; settled_at: string | null; method: string; category?: string; expense_type?: string };
export function businessExpenses(entries: FinancialEntry[]) {
  return entries.filter(e => e.kind === "payable" && e.status === "settled" && e.settled_at).map(e => ({ id: e.id, category: e.category || "Contas pagas", description: e.description, amount: Number(e.amount), spent_on: e.settled_at?.slice(0,10) ?? "", method: e.method }));
}
export function pendingExpenses(entries: FinancialEntry[], from: string, to: string) {
  return entries.filter(e => e.kind === "payable" && e.status === "pending" && e.due_on >= from && e.due_on <= to);
}