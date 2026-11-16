import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { LegalLinks } from "./LegalLinks";
import { toast } from "sonner";
import { useSession } from "@/hooks/session-context";
import { openCheckout } from "@/lib/paddle";
import { PLANS, PRICE_IDS, TRIAL_DAYS, brl, yearlyPerMonth, yearlySavings, yearlySavingsPct, type Billing } from "@/lib/plans";

export function Pricing() {
  const [billing, setBilling] = useState<Billing>("anual");
  const [busy, setBusy] = useState<string | null>(null);
  const { session } = useSession();
  const user = session?.user;
  async function buy(priceId: string) {
    if (!user) return;
    setBusy(priceId);
    try {
      await openCheckout({ priceId, userId: user.id, email: user.email });
    } catch {
      toast.error("Não foi possível abrir o pagamento. Tente de novo.");
    } finally {
      setBusy(null);
    }
  }
  return (
    <div>
      <div className="mx-auto flex w-fit items-center gap-1 rounded-full border border-border bg-card p-1 shadow-soft">
        {(["mensal", "anual"] as const).map((b) => (
          <Button
            key={b}
            type="button"
            variant="ghost"
            aria-pressed={billing === b}
            onClick={() => setBilling(b)}
            className={cn(
              "rounded-full px-5 py-2 text-sm font-semibold transition-colors",
              billing === b ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {b === "mensal" ? "Mensal" : "Anual"}
            {b === "anual" && (
              <span className={cn("ml-2 rounded-full px-2 py-0.5 text-xs", billing === b ? "bg-leaf text-accent-foreground" : "bg-secondary text-secondary-foreground")}>
                Economize {Math.min(...PLANS.map(yearlySavingsPct))}%
              </span>
            )}
          </Button>
        ))}
      </div>

      <div className="mx-auto mt-10 grid max-w-4xl gap-6 md:grid-cols-2">
        {PLANS.map((p) => {
          const price = billing === "mensal" ? p.monthly : yearlyPerMonth(p);
          return (
            <div
              key={p.id}
              className={cn(
                "relative flex flex-col rounded-3xl border p-8",
                p.highlight ? "border-transparent bg-gradient-deep text-deep-foreground shadow-lift" : "border-border bg-card shadow-soft",
              )}
            >
              {p.highlight && (
                <span className="absolute -top-3 left-8 rounded-full bg-leaf px-3 py-1 text-xs font-bold text-accent-foreground">
                  Mais escolhido
                </span>
              )}
              <h3 className="text-2xl font-bold">{p.name}</h3>
              <p className={cn("mt-1 text-sm", p.highlight ? "text-deep-foreground/70" : "text-muted-foreground")}>{p.tagline}</p>
              <div className="mt-6 flex items-end gap-1">
                <span className="font-display text-5xl font-bold tracking-tight">{brl(price)}</span>
                <span className={cn("pb-2 text-sm", p.highlight ? "text-deep-foreground/70" : "text-muted-foreground")}>/mês</span>
              </div>
              <p className={cn("mt-1 h-5 text-xs", p.highlight ? "text-deep-foreground/60" : "text-muted-foreground")}>
                {billing === "anual" ? `${brl(p.yearly)} cobrados uma vez por ano` : "Cobrado todo mês"}
              </p>
              <p className={cn("mt-3 text-sm font-semibold", p.highlight ? "text-leaf" : "text-primary")}>
                Economize {brl(yearlySavings(p))} por ano ({yearlySavingsPct(p)}%) no anual.
              </p>
              <ul className="mt-6 flex-1 space-y-3 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-3">
                    <Check className={cn("mt-0.5 h-4 w-4 shrink-0", p.highlight ? "text-leaf" : "text-primary")} />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              {user ? (
                <Button
                  size="lg"
                  variant={p.highlight ? "leaf" : "default"}
                  className="mt-8 w-full"
                  disabled={busy !== null}
                  onClick={() => void buy(PRICE_IDS[p.id][billing])}
                >
                  {busy === PRICE_IDS[p.id][billing] ? "Abrindo…" : `Assinar ${p.name}`}
                </Button>
              ) : (
                <Button asChild size="lg" variant={p.highlight ? "leaf" : "default"} className="mt-8 w-full">
                  <Link to="/auth" search={{ modo: "cadastro", redirect: "/planos" }}>Começar {TRIAL_DAYS} dias grátis</Link>
                </Button>
              )}
            </div>
          );
        })}
      </div>
      <div className="mx-auto mt-8 max-w-3xl space-y-3 px-5"><p className="text-center text-xs text-muted-foreground">Assinaturas renovam automaticamente até o cancelamento. Anual em pagamento único. O cadastro gratuito não autoriza cobrança; confira o total no checkout.</p><LegalLinks /></div>
    </div>
  );
}
