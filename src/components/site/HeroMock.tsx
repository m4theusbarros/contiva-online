import { ArrowDownRight, ArrowUpRight, CreditCard, Home, Sparkles, Target } from "lucide-react";

/** Illustrative preview of the Contiva dashboard (sample numbers). */
export function HeroMock() {
  return (
    <div className="relative mx-auto w-full max-w-lg">
      <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-gradient-leaf opacity-20 blur-3xl" />
      <div className="rounded-3xl border border-border bg-card p-5 shadow-lift">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Saldo previsto · Novembro</p>
            <p className="whitespace-nowrap font-display text-3xl font-bold tracking-tight sm:text-4xl">R$ 3.482,90</p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
            <ArrowUpRight className="h-3.5 w-3.5" /> 12% vs. outubro
          </span>
        </div>

        <div className="mt-5 grid grid-cols-12 items-end gap-1.5" aria-hidden>
          {[38, 52, 44, 61, 48, 70, 58, 66, 74, 63, 80, 72].map((h, i) => (
            <div
              key={i}
              className={i === 10 ? "rounded-md bg-gradient-leaf" : "rounded-md bg-leaf-soft"}
              style={{ height: `${h}px` }}
            />
          ))}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-muted p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <CreditCard className="h-4 w-4" /> Cartões
            </div>
            <p className="mt-1 font-display text-xl font-bold">R$ 1.240,00</p>
            <p className="text-xs text-muted-foreground">3 parcelas em aberto</p>
          </div>
          <div className="rounded-2xl bg-muted p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <Home className="h-4 w-4" /> Divisão da casa
            </div>
            <div className="mt-2 flex h-2.5 overflow-hidden rounded-full">
              <div className="w-[58%] bg-primary" />
              <div className="w-[42%] bg-leaf" />
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">Você 58% · Ana 42%</p>
          </div>
        </div>

        <ul className="mt-4 divide-y divide-border text-sm">
          {[
            { n: "Aluguel", v: "R$ 2.100,00", out: true },
            { n: "Salário", v: "R$ 6.800,00", out: false },
            { n: "Mercado", v: "R$ 642,35", out: true },
          ].map((r) => (
            <li key={r.n} className="flex items-center justify-between py-2.5">
              <span className="flex items-center gap-2">
                {r.out ? (
                  <ArrowDownRight className="h-4 w-4 text-destructive" />
                ) : (
                  <ArrowUpRight className="h-4 w-4 text-primary" />
                )}
                {r.n}
              </span>
              <span className="font-semibold tabular-nums">{r.v}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="animate-float absolute -left-6 top-24 hidden rounded-2xl border border-border bg-card p-3 shadow-soft sm:block">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <Target className="h-4 w-4 text-primary" /> Viagem a dois
        </div>
        <div className="mt-2 h-2 w-36 overflow-hidden rounded-full bg-muted">
          <div className="h-full w-[62%] bg-gradient-leaf" />
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground">62% da meta</p>
      </div>

      <div className="animate-float absolute -bottom-6 -right-4 hidden max-w-[15rem] rounded-2xl bg-deep p-3.5 text-deep-foreground shadow-lift sm:block" style={{ animationDelay: "1.5s" }}>
        <div className="flex items-center gap-2 text-xs font-semibold text-leaf">
          <Sparkles className="h-4 w-4" /> Assistente
        </div>
        <p className="mt-1 text-xs text-deep-foreground/80">“Comprei um tênis de R$ 600 em 3x no cartão”</p>
        <p className="mt-1.5 text-xs font-semibold">✓ 3 parcelas de R$ 200 lançadas</p>
      </div>
    </div>
  );
}
