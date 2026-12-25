import { Link } from "@tanstack/react-router";
import { Clock3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTrialDays } from "@/lib/use-trial-days";

export function TrialNotice({ endsAt, service }: { endsAt: string | null; service: "finance" | "restaurant" | "hospitality" | "barbershop" }) {
  const days = useTrialDays(endsAt);
  const label = service === "barbershop" ? "Barbearia" : service === "finance" ? "Finanças" : service === "restaurant" ? "Restaurante" : "Hospedagem";
  const to = service === "barbershop" ? "/planos-barbearia" : service === "finance" ? "/planos" : service === "restaurant" ? "/planos-restaurante" : "/planos-hospedagem";
  return <aside aria-label={`Teste grátis de ${label}`} className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-accent px-4 py-3 text-accent-foreground">
    <div className="flex min-w-0 items-start gap-2"><Clock3 className="mt-0.5 h-4 w-4 shrink-0" /><div className="text-sm"><p className="font-semibold">{days === null ? `Teste grátis de ${label}` : days === 0 ? `Seu teste grátis de ${label} terminou` : `Teste grátis de ${label}: ${days} ${days === 1 ? "dia restante" : "dias restantes"}`}</p><p>Ao terminar, assine um plano mensal ou anual para continuar. Seus dados ficam guardados.</p></div></div>
    <Button size="sm" asChild><Link to={to}>Assinar mensal ou anual</Link></Button>
  </aside>;
}