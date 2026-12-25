export const TRIAL_DAYS = 7;

export type PlanId = "individual" | "casal";
export type Billing = "mensal" | "anual";

/** Public business offers; not yet connected to a payment catalog. */
export const BUSINESS_PLANS = {
  restaurant: { name: "Restaurante", monthly: 39.99, yearly: 399.9, trialDays: TRIAL_DAYS, teamLimit: null },
  hospitality: { name: "Hospedagem", monthly: 45.99, yearly: 459.9, trialDays: TRIAL_DAYS, teamLimit: null, roomLimit: null },
  barbershop: { name: "Barbearia", monthly: 29.99, yearly: 299.9, trialDays: TRIAL_DAYS, teamLimit: null },
} as const;

export interface Plan {
  id: PlanId;
  name: string;
  tagline: string;
  monthly: number; // R$ por mês no plano mensal
  yearly: number; // R$ por ano no plano anual
  trialDays: number;
  features: string[];
  highlight?: boolean;
}

export const PLANS: Plan[] = [
  {
    id: "individual",
    name: "Individual",
    tagline: "Para organizar o seu dinheiro",
    monthly: 8.99,
    yearly: 89.9,
    trialDays: TRIAL_DAYS,
    features: [
      "Painel mensal: acompanhe entradas, saídas e saldo previsto",
      "Cartões: organize faturas e parcelas nos respectivos meses",
      "Contas programadas: acompanhe vencimentos e marque pagamentos",
      "Fluxo de caixa: consulte a previsão dos próximos 6 meses",
      "Categorias e metas: distribua seu orçamento e acompanhe objetivos",
      "Importação: traga extratos e faturas com classificação por categoria",
      "Relatórios: consulte gastos e imprima ou salve como PDF",
      "Calendário: baixe lembretes de vencimento para importar no seu calendário",
    ],
  },
  {
    id: "casal",
    name: "Casal",
    tagline: "Para quem divide a casa",
    monthly: 12.99,
    yearly: 129.9,
    trialDays: TRIAL_DAYS,
    highlight: true,
    features: [
      "Todos os serviços do Individual para duas contas de acesso",
      "Casa compartilhada: convide seu parceiro por um link com validade",
      "Contas da casa: acompanhem despesas compartilhadas e sua divisão",
      "Metas do casal: acompanhem juntos os objetivos da casa",
      "Privacidade: gastos pessoais ficam separados dos dados compartilhados",
    ],
  },
];

/** Checkout price IDs (must match the payment catalog). */
export const PRICE_IDS: Record<PlanId, Record<Billing, string>> = {
  individual: { mensal: "individual_monthly", anual: "individual_yearly" },
  casal: { mensal: "casal_monthly", anual: "casal_yearly" },
};

export const brl = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Equivalent monthly price when paying yearly. */
export const yearlyPerMonth = (p: Pick<Plan, "yearly">) => Math.round(Math.round(p.yearly * 100) / 12) / 100;

/** Price of 12 monthly payments, shown crossed out next to the yearly price. */
export const yearlyFullPrice = (p: Pick<Plan, "monthly">) => Math.round(p.monthly * 12 * 100) / 100;

/** % saved by paying yearly instead of 12 monthly payments. */
export const yearlySavings = (p: Pick<Plan, "monthly" | "yearly">) =>
  Math.max(0, Math.round((p.monthly * 12 - p.yearly) * 100) / 100);
export const yearlySavingsPct = (p: Pick<Plan, "monthly" | "yearly">) =>
  Math.floor((yearlySavings(p) / (p.monthly * 12)) * 100);

/** Whole days left in the free trial (0 when it has ended). */
export function trialDaysLeft(trialEndsAt: string | Date, now: Date = new Date()): number {
  const end = new Date(trialEndsAt).getTime();
  const diff = end - now.getTime();
  if (!Number.isFinite(diff) || diff <= 0) return 0;
  return Math.ceil(diff / 86_400_000);
}
