import { Link, useNavigate } from "@tanstack/react-router";
import { BedDouble, UtensilsCrossed, Wallet, Scissors } from "lucide-react";
import type { MouseEvent } from "react";

export type Solution = "finance" | "hospitality" | "restaurant" | "barbershop";
type Props = { current: Solution; tone?: "light" | "dark"; beforeLeave?: () => Promise<void> };

/** Switches between the three Contiva solutions; each destination still checks its own access. */
export function SolutionSwitcher({ current, tone = "light", beforeLeave }: Props) {
  const navigate = useNavigate();
  const go = (event: MouseEvent, run: () => Promise<void>) => {
    if (!beforeLeave) return;
    event.preventDefault();
    void beforeLeave().then(run, () => undefined);
  };
  const cls = (s: Solution) => `solution-switch-item${current === s ? " is-current" : ""}`;
  const aria = (s: Solution) => (current === s ? ({ "aria-current": "page" } as const) : {});
  return <nav className={`solution-switch${tone === "dark" ? " is-dark" : ""}`} aria-label="Soluções Contiva">
    <Link to="/app" className={cls("finance")} {...aria("finance")} onClick={e => go(e, () => navigate({ to: "/app" }))}><Wallet className="h-4 w-4" />Finanças</Link>
    <Link to="/empresas" search={{ tipo: "hospitality" }} className={cls("hospitality")} {...aria("hospitality")} onClick={e => go(e, () => navigate({ to: "/empresas", search: { tipo: "hospitality" } }))}><BedDouble className="h-4 w-4" />Hospedagem</Link>
    <Link to="/empresas" search={{ tipo: "restaurant" }} className={cls("restaurant")} {...aria("restaurant")} onClick={e => go(e, () => navigate({ to: "/empresas", search: { tipo: "restaurant" } }))}><UtensilsCrossed className="h-4 w-4" />Restaurante</Link>
    <Link to="/empresas" search={{ tipo: "barbershop" }} className={cls("barbershop")} {...aria("barbershop")} onClick={e => go(e, () => navigate({ to: "/empresas", search: { tipo: "barbershop" } }))}><Scissors className="h-4 w-4" />Barbearia</Link>
  </nav>;
}
