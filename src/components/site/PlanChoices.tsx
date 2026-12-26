import { useState, type PointerEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BedDouble, Check, PiggyBank, UtensilsCrossed, Scissors } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/session-context";
import { getPaddleEnvironment, openCheckout } from "@/lib/paddle";
import { supabase } from "@/integrations/supabase/client";
import { hasFinanceSubscription } from "@/lib/plan-access";
import { BUSINESS_PLANS, PLANS, PRICE_IDS, brl, yearlyFullPrice, yearlySavings, type Billing, type PlanId } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { LegalLinks } from "./LegalLinks";
import { AnnualDeal } from "./AnnualDeal";

const businessServices = {
  barbershop: ["Agenda por profissional e bloqueios de horários", "Clientes e histórico de atendimentos", "Serviços com preços e duração", "Produtos com estoque", "Profissionais e comissões registradas", "Recebimentos manuais, despesas e resultado", "Clube com pagamentos manuais", "Metas de recebimentos", "Equipe e permissões, sem limite"],
  restaurant: ["Cardápio com categorias, preços e disponibilidade", "Mesas e pedidos de balcão", "Pedidos com itens, quantidades e observações", "Acompanhamento do preparo e impressão para cozinha", "Fechamento e cálculo da divisão da conta", "Relatório de vendas com exportação", "Contas a pagar e receber, clientes, fornecedores e caixa manual", "Estoque: insumos, entradas, perdas, custo médio e reposição", "Fornecedores: cadastro, contatos e vínculo com compras", "Fichas técnicas: ingredientes, rendimento e custo por porção", "CMV dos novos pedidos com ficha e baixa de estoque no fechamento", "Equipe sem limite, com papéis e convites"],
  hospitality: ["Quartos sem limite, com capacidade e tarifas", "Reservas e calendário de ocupação", "Proteção contra reservas sobrepostas", "Hóspedes e pré-check-in por link", "Check-in, check-out e tarefas de limpeza", "Bloqueios de quartos para manutenção", "Consumos, recebimentos, despesas e relatórios", "Contas a pagar e receber, clientes, fornecedores e caixa manual", "Equipe sem limite, com papéis e convites"],
};

export function PlanChoices() {
  const [finance, setFinance] = useState<PlanId>("individual");
  const [billing, setBilling] = useState<Billing>("anual");
  const [busy, setBusy] = useState(false);
  const { session, ready } = useSession();
  const access = useQuery({
    queryKey: ["plan-choices-access", session?.user.id, getPaddleEnvironment()],
    enabled: ready && Boolean(session),
    queryFn: async () => {
      if (!session) return { finance: undefined, restaurant: undefined, hospitality: undefined, barbershop: undefined, permanent: false };
      const [status, entitlements] = await Promise.all([
        supabase.rpc("my_service_access", { check_env: getPaddleEnvironment() }),
        supabase.from("service_entitlements").select("service,permanent").eq("user_id", session.user.id),
      ]);
      if (status.error) throw status.error;
      if (entitlements.error) throw entitlements.error;
      const map = status.data && typeof status.data === "object" && !Array.isArray(status.data) ? status.data : {};
      const financeAccess = "finance" in map && typeof map["finance"] === "string" ? map["finance"] : undefined;
      return { finance: financeAccess, restaurant: "restaurant" in map ? map["restaurant"] : undefined, hospitality: "hospitality" in map ? map["hospitality"] : undefined, barbershop: "barbershop" in map ? map["barbershop"] : undefined, permanent: entitlements.data.some(row => row.service === "finance" && row.permanent) };
    },
  });
  const alreadySubscribed = hasFinanceSubscription(access.data?.finance, access.data?.permanent ?? false);
  const financialPlan = PLANS.find(p => p.id === finance);
  if (!financialPlan) return null;
  const choices = [
    { id: "barbershop", title: "Barbearia", subtitle: "Agenda, clientes e resultados em dia.", icon: Scissors, plan: BUSINESS_PLANS.barbershop, services: businessServices.barbershop },
    { id: "restaurant", title: "Restaurante", subtitle: "Da mesa ao fechamento do pedido.", icon: UtensilsCrossed, plan: BUSINESS_PLANS.restaurant, services: businessServices.restaurant },
    { id: "hospitality", title: "Hospedagem", subtitle: "Reservas e operação da sua hospedagem.", icon: BedDouble, plan: BUSINESS_PLANS.hospitality, services: businessServices.hospitality },
    { id: "finance", title: "Finanças", subtitle: "Seu dinheiro, sozinho ou a dois.", icon: PiggyBank, plan: financialPlan, services: financialPlan.features },
  ];
  async function buy(service: "finance" | "restaurant" | "hospitality" | "barbershop" = "finance") {
    if (!session || busy || !access.isSuccess || (service === "finance" ? alreadySubscribed : access.data?.[service] === "paid")) return;
    setBusy(true);
    try { await openCheckout({ priceId: service === "finance" ? PRICE_IDS[finance][billing] : `${service}_${billing === "mensal" ? "monthly" : "yearly"}`, userId: session.user.id, email: session.user.email }); }
    catch { toast.error("Não foi possível abrir o pagamento. Tente novamente."); }
    finally { setBusy(false); }
  }
  function resetTilt(event: PointerEvent<HTMLElement>) {
    event.currentTarget.style.setProperty("--plan-x", "0");
    event.currentTarget.style.setProperty("--plan-y", "0");
  }
  function tilt(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--plan-x", Math.max(-1, Math.min(1, (event.clientX - box.left) / box.width * 2 - 1)).toFixed(3));
    event.currentTarget.style.setProperty("--plan-y", Math.max(-1, Math.min(1, (event.clientY - box.top) / box.height * 2 - 1)).toFixed(3));
  }
  return <><section aria-label="Como escolher seu plano" className="mb-7 rounded-2xl border border-border bg-card p-5 sm:p-6">
    <div className="grid gap-5 sm:grid-cols-3">{["Escolha seu serviço", "Compare mensal e anual", "Teste grátis ou assine"].map((step, index) => <div key={step} className="flex items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-primary">{index + 1}</span><p className="text-sm font-semibold">{step}</p></div>)}</div>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5"><div><h2 className="text-sm font-semibold">Como prefere pagar?</h2><p className="mt-1 text-xs text-muted-foreground">A escolha vale para os quatro serviços. Você contrata apenas o que precisar.</p></div><div className="flex gap-1 rounded-xl border border-border bg-background p-1" role="group" aria-label="Periodicidade dos planos">{(["mensal", "anual"] as const).map(period => <Button key={period} variant={billing === period ? "default" : "ghost"} className="h-auto min-h-10 flex-col gap-0.5 px-5" onClick={() => setBilling(period)} aria-pressed={billing === period}>{period === "mensal" ? "Mensal" : <>Anual<span className="text-[9px] font-bold tracking-wide">2 MESES GRÁTIS</span></>}</Button>)}</div></div>
  </section><div className="grid items-stretch gap-5 lg:grid-cols-2">
    {choices.map(choice => <article key={choice.id} aria-label={`Plano ${choice.title}`} onPointerMove={tilt} onPointerLeave={resetTilt} className="plan-interactive-card flex min-w-0 flex-col rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-6">
      <header className="min-h-24 space-y-3"><choice.icon className="h-7 w-7 text-primary" /><h2 className="text-2xl font-bold">{choice.title}</h2><p className="text-sm text-muted-foreground">{choice.subtitle}</p></header>
      <div className="mt-5 flex min-h-10 items-center gap-2">
        {choice.id === "finance" ? <div className="flex gap-2" role="group" aria-label="Tipo de Finanças">{(["individual", "casal"] as const).map(id => <Button key={id} variant={finance === id ? "default" : "outline"} aria-pressed={finance === id} onClick={() => setFinance(id)}>{id === "individual" ? "Individual" : "Casal"}</Button>)}</div> : <span className="text-sm font-semibold text-primary">Equipe sem limite{choice.id === "hospitality" ? " · Quartos sem limite" : ""}</span>}
      </div>
      <p className="mt-2 min-h-8 text-xs text-muted-foreground">{choice.id === "finance" ? finance === "individual" ? "Para cuidar do seu dinheiro sozinho." : "Tudo do Individual, com duas contas e despesas da casa compartilhadas." : choice.id === "restaurant" ? "Para bares e restaurantes organizarem sua operação." : choice.id === "barbershop" ? "Para barbearias organizarem agenda, equipe e atendimentos." : "Para pousadas e hospedagens organizarem sua operação."}</p>
      <p className="mt-3 text-sm font-semibold text-primary">{choice.plan.trialDays} dias grátis para experimentar</p>
      <p className="mt-2 text-sm text-muted-foreground">Assinatura exclusiva de {choice.title}. Não inclui os outros serviços.</p>
      <div className="mt-5 rounded-xl bg-muted/60 p-4"><p className="text-xs font-medium text-muted-foreground">{billing === "mensal" ? "Seu plano mensal" : "Seu plano anual"}</p><p className="mt-2 font-display text-4xl font-semibold tracking-tight">{brl(billing === "mensal" ? choice.plan.monthly : choice.plan.yearly)}<span className="ml-1 text-sm font-normal text-muted-foreground">/{billing === "mensal" ? "mês" : "ano"}</span></p><p className="mt-2 text-xs text-muted-foreground">{billing === "mensal" ? "Cobrança mensal. Cancele quando precisar." : "Pagamento único por ano. 2 meses grátis em relação ao mensal."}</p></div>
      <dl className="mt-4 space-y-3 border-y border-border py-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><dt className="text-sm text-muted-foreground">Mensal</dt><dd><span className="text-base font-semibold">{brl(choice.plan.monthly)}</span><span className="text-sm text-muted-foreground">/mês</span></dd></div>
        <div className="flex flex-wrap items-baseline justify-between gap-2"><dt className="text-sm text-muted-foreground">Anual</dt><dd><span className="text-base font-semibold">{brl(choice.plan.yearly)}</span><span className="text-sm text-muted-foreground">/ano</span></dd></div>
        <AnnualDeal plan={choice.plan} />
      </dl>
      {choice.id === "finance" ? <div className="mt-4 space-y-3">
        {!ready || (session && access.isPending) ? <Button className="w-full" disabled>Conferindo acesso…</Button> : session && access.isError ? <Button className="w-full" variant="outline" onClick={() => void access.refetch()}>Conferir acesso novamente</Button> : session && alreadySubscribed ? <><p className="text-sm font-semibold text-primary">{access.data?.permanent ? "Acesso permanente · Individual e Casal incluídos" : "Finanças já contratadas · Casal inclui Individual"}</p><Button className="w-full" asChild><Link to="/app">Acessar Finanças</Link></Button><Button className="w-full" variant="outline" asChild><Link to="/conta">Minha assinatura</Link></Button></> : session ? <Button className="w-full" disabled={busy} onClick={() => void buy()}>{busy ? "Abrindo…" : `Assinar ${financialPlan.name} ${billing}`}</Button> : <Button className="w-full" asChild><Link to="/auth" search={{ modo: "cadastro", redirect: "/planos" }}>Testar Finanças grátis por 7 dias</Link></Button>}
        <p className="text-xs text-muted-foreground">{financialPlan.name} · {billing === "mensal" ? `${brl(financialPlan.monthly)}/mês` : <><s>{brl(yearlyFullPrice(financialPlan))}</s> {brl(financialPlan.yearly)}/ano · 2 meses grátis, economia de {brl(yearlySavings(financialPlan))}</>}</p>
      </div> : <div className="mt-4 space-y-3">
        <Button asChild className="w-full"><Link to="/empresas" search={{ tipo: choice.id === "barbershop" ? "barbershop" : choice.id === "restaurant" ? "restaurant" : "hospitality" }}>{session ? `Acessar ${choice.title}` : `Testar grátis por ${choice.plan.trialDays} dias`}</Link></Button>
        <Button asChild variant="outline" className="w-full"><Link to={choice.id === "barbershop" ? "/planos-barbearia" : choice.id === "restaurant" ? "/planos-restaurante" : "/planos-hospedagem"}>Detalhes do plano</Link></Button>

        {session && (choice.id === "restaurant" || choice.id === "hospitality" || choice.id === "barbershop") && (access.data?.[choice.id] === "paid" ? <p className="text-sm font-semibold text-primary">Serviço já contratado ou permanente</p> : <Button className="w-full" disabled={busy || !access.isSuccess} onClick={() => void buy(choice.id as "restaurant" | "hospitality" | "barbershop")}>{busy ? "Abrindo…" : `Assinar ${choice.title} ${billing}`}</Button>)}
        <p className={cn("text-xs text-muted-foreground")}>{billing === "mensal" ? `${brl(choice.plan.monthly)}/mês` : <><s>{brl(yearlyFullPrice(choice.plan))}</s> {brl(choice.plan.yearly)}/ano · 2 meses grátis, economia de {brl(yearlySavings(choice.plan))}</>} · Confira o total antes de pagar.</p>
      </div>}
      <div className="mt-6 border-t border-border pt-5"><h3 className="font-semibold">Principais recursos</h3><ul className="mt-3 space-y-2.5">{choice.services.slice(0, 3).map(service => <li key={service} className="flex gap-2 text-sm leading-relaxed"><Check className="mt-1 h-4 w-4 shrink-0 text-primary" /><span>{service}</span></li>)}</ul><details className="mt-4"><summary className="cursor-pointer rounded-md py-2 text-sm font-semibold text-primary focus-visible:outline-2 focus-visible:outline-ring">Ver todos os recursos de {choice.title}</summary><ul className="mt-3 space-y-2.5">{choice.services.slice(3).map(service => <li key={service} className="flex gap-2 text-sm leading-relaxed"><Check className="mt-1 h-4 w-4 shrink-0 text-primary" /><span>{service}</span></li>)}</ul></details></div>
      <Link to={choice.id === "finance" ? "/financas" : choice.id === "barbershop" ? "/barbearia" : choice.id === "restaurant" ? "/restaurante" : "/hospedagem"} className="mt-auto flex items-center gap-1.5 pt-5 text-xs font-semibold text-primary">Conhecer {choice.title}<ArrowRight size={13} /></Link>
    </article>)}
  </div><div className="mt-8 space-y-3"><p className="text-center text-xs text-muted-foreground">Assinaturas pagas renovam automaticamente até o cancelamento; anual em pagamento único. O teste de cadastro não cria cobrança. Consulte os documentos antes de contratar.</p><LegalLinks /></div></>;
}