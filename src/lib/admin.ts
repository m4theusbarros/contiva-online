export const ADMIN_SERVICES = [["finance", "Finanças"], ["hospitality", "Hospedagem"], ["restaurant", "Restaurante"], ["barbershop", "Barbearia"]] as const;
export type AdminService = (typeof ADMIN_SERVICES)[number][0];
export type ServiceState = { permanent: boolean; trialEndsAt: string | null; subscription: string | null };
export type AccessStatus = "liberado" | "pagando" | "teste" | "vencido" | "sem_acesso";

export function readServiceState(raw: unknown): ServiceState {
  const o = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const trial = o["trial_ends_at"]; const sub = o["subscription"];
  return { permanent: o["permanent"] === true, trialEndsAt: typeof trial === "string" ? trial : null, subscription: typeof sub === "string" ? sub : null };
}

/** Liberação do administrador vale mais que assinatura, que vale mais que teste. */
export function accessStatus(s: ServiceState, now: Date = new Date()): AccessStatus {
  if (s.permanent) return "liberado";
  if (s.subscription) return "pagando";
  if (!s.trialEndsAt) return "sem_acesso";
  return new Date(s.trialEndsAt).getTime() > now.getTime() ? "teste" : "vencido";
}

export function statusLabel(s: ServiceState, now: Date = new Date()): string {
  const st = accessStatus(s, now);
  if (st === "liberado") return "Liberado por você";
  if (st === "pagando") return s.subscription === "casal_plan" ? "Pagando · Casal" : "Pagando";
  if (st === "teste") return `Em teste até ${new Date(s.trialEndsAt ?? "").toLocaleDateString("pt-BR")}`;
  return st === "vencido" ? "Teste vencido" : "Sem acesso";
}
