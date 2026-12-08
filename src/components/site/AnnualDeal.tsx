import { brl, yearlyFullPrice, yearlyPerMonth, yearlySavings } from "@/lib/plans";

/** Annual offer summary: crossed-out 12-month price, annual price, saving and monthly equivalent. */
export function AnnualDeal({ plan }: { plan: { monthly: number; yearly: number } }) {
  return (
    <div className="space-y-1.5 rounded-md bg-secondary p-3 text-left text-secondary-foreground">
      <span className="inline-block rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold tracking-wide text-primary-foreground">2 MESES GRÁTIS</span>
      <p className="text-sm">
        <span className="sr-only">De </span><s className="text-muted-foreground">{brl(yearlyFullPrice(plan))}</s>{" "}
        <span className="sr-only">por </span><strong className="text-base">{brl(plan.yearly)}</strong>/ano
      </p>
      <p className="text-sm font-semibold text-primary">Economize {brl(yearlySavings(plan))} em um ano</p>
      <p className="text-xs text-muted-foreground">Equivale a {brl(yearlyPerMonth(plan))}/mês. Anual cobrado em pagamento único.</p>
    </div>
  );
}
