export const TRIAL_DAYS = 7;

export type PlanId = "individual" | "casal";
export type Billing = "mensal" | "anual";

/** Public business offers; not yet connected to a payment catalog. */
export const BUSINESS_PLANS = {
  restaurant: { name: "Restaurante", monthly: 59.9, yearly: 599, teamLimit: null },
  hospitality: { name: "Hospedagem", monthly: 79.9, yearly: 799, teamLimit: null, roomLimit: null },
} as const;

export interface Plan {
  id: PlanId;
  name: string;
  tagline: string;
  monthly: number; // R$ por mês no plano mensal
  yearly: number; // R$ por ano no plano anual
  features: string[];
  highlight?: boolean;
}

export const PLANS: Plan[] = [
  {
    id: "individual",
    name: "Individual",
    tagline: "Para organizar o seu dinheiro",
    monthly: 19.9,
    yearly: 199,
    features: [
      "Visão geral do mês e saldo previsto",
      "Cartões, faturas e parcelas",
      "Fluxo de caixa dos próximos 6 meses",
      "Orçamento por categoria e metas",
      "Importação de extrato",
    ],
  },
  {
    id: "casal",
    name: "Casal",
    tagline: "Para quem divide a casa",
    monthly: 29.9,
    yearly: 299,
    highlight: true,
    features: [
      "Tudo do Individual, para duas contas",
      "Casa compartilhada com convite por link",
      "Divisão automática das contas da casa",
      "Metas do casal",
      "Cada um mantém seus gastos pessoais privados",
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
export const yearlyPerMonth = (p: Plan) => Math.round((p.yearly / 12) * 100) / 100;

/** % saved by paying yearly instead of 12 monthly payments. */
export const yearlySavingsPct = (p: Plan) => Math.round((1 - p.yearly / (p.monthly * 12)) * 100);

/** Whole days left in the free trial (0 when it has ended). */
export function trialDaysLeft(trialEndsAt: string | Date, now: Date = new Date()): number {
  const end = new Date(trialEndsAt).getTime();
  const diff = end - now.getTime();
  if (diff <= 0) return 0;
  return Math.ceil(diff / 86_400_000);
}
