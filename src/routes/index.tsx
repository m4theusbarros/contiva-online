import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CalendarClock,
  CreditCard,
  FileUp,
  HeartHandshake,
  Home,
  LineChart,
  LockKeyhole,
  PiggyBank,
  Sparkles,
  Target,
  Users,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { HeroMock } from "@/components/site/HeroMock";
import { Pricing } from "@/components/site/Pricing";
import { TRIAL_DAYS } from "@/lib/plans";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Contiva — suas finanças, finalmente em ordem" },
      {
        name: "description",
        content:
          "Organize salário, cartões, contas da casa e metas, sozinho ou a dois. Teste a Contiva grátis por 7 dias.",
      },
      { property: "og:title", content: "Contiva — suas finanças, finalmente em ordem" },
      {
        property: "og:description",
        content: "Salário, cartões, contas da casa e metas em um só lugar. Para você ou para o casal.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FEATURES = [
  { icon: LineChart, t: "Visão geral do mês", d: "Saldo previsto, contas a pagar e quanto sobra — antes do mês acabar." },
  { icon: CreditCard, t: "Cartões e parcelas", d: "Cada fatura e cada parcela no mês certo, sem planilha." },
  { icon: CalendarClock, t: "Fluxo de caixa", d: "Veja os próximos 6 meses e evite surpresas com gastos programados." },
  { icon: Target, t: "Orçamento e metas", d: "Limites por categoria e metas com progresso de verdade." },
  { icon: FileUp, t: "Importe o extrato", d: "Traga os lançamentos do banco em segundos." },
  { icon: Sparkles, t: "Feito para casais", d: "Divida a casa com quem você ama e vejam juntos para onde vai o dinheiro." },
];

const FAQ = [
  {
    q: "Como funciona o teste grátis?",
    a: `Você cria sua conta e usa tudo por ${TRIAL_DAYS} dias. Depois disso, escolhe o plano Individual ou Casal para continuar.`,
  },
  {
    q: "Meus dados ficam seguros?",
    a: "Seus dados ficam salvos na nuvem, ligados à sua conta. No plano Casal, só as contas da casa são compartilhadas — seus gastos pessoais continuam privados.",
  },
  {
    q: "Como meu parceiro entra na casa?",
    a: "Você envia um link de convite. A pessoa cria a conta dela, aceita o convite e vocês passam a ver as mesmas contas da casa.",
  },
  {
    q: "Funciona no celular?",
    a: "Sim. A Contiva funciona no navegador do celular, do tablet e do computador, sempre sincronizada.",
  },
  {
    q: "Posso trocar de plano depois?",
    a: "Pode. Você começa no Individual e muda para o Casal quando quiser, ou ao contrário.",
  },
];

function Index() {
  return (
    <div className="min-h-screen">
      <SiteHeader />

      {/* Hero */}
      <section className="grid-paper relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-16 px-5 pb-24 pt-16 md:pt-24 lg:grid-cols-[1.05fr_1fr]">
          <div className="animate-rise">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-primary shadow-soft">
              <span className="h-1.5 w-1.5 rounded-full bg-leaf" /> {TRIAL_DAYS} dias grátis para testar
            </span>
            <h1 className="mt-6 text-5xl font-bold leading-[1.02] md:text-6xl lg:text-7xl">
              Suas finanças, <span className="text-gradient-leaf">finalmente</span> em ordem.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted-foreground">
              A Contiva junta salário, cartões, contas da casa e metas em um só lugar. Planeje o mês, veja para onde vai o
              dinheiro e decidam juntos — se você dividir a casa com alguém.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/auth" search={{ modo: "cadastro" }}>Começar grátis</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/planos">Ver planos</Link>
              </Button>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">Sem compromisso · Funciona no celular e no computador</p>
          </div>
          <div className="animate-rise" style={{ animationDelay: "0.15s" }}>
            <HeroMock />
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="recursos" className="scroll-mt-20 px-5 py-24">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">Recursos</p>
            <h2 className="mt-3 text-4xl font-bold md:text-5xl">Tudo o que o seu mês precisa, sem planilha.</h2>
          </div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.t} className="group rounded-3xl border border-border bg-card p-7 shadow-soft transition-transform hover:-translate-y-1">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary transition-colors group-hover:bg-gradient-leaf group-hover:text-primary-foreground">
                  <f.icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 text-xl font-bold">{f.t}</h3>
                <p className="mt-2 text-muted-foreground">{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Couple */}
      <section id="casal" className="scroll-mt-20 px-5 pb-24">
        <div className="mx-auto grid max-w-6xl gap-10 overflow-hidden rounded-[2rem] bg-gradient-deep p-8 text-deep-foreground md:p-14 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-leaf">Para você ou para vocês dois</p>
            <h2 className="mt-3 text-4xl font-bold md:text-5xl">Dividir a casa sem dividir a paz.</h2>
            <p className="mt-5 text-deep-foreground/75">
              No plano Casal, cada um tem sua conta. As contas da casa ficam compartilhadas e divididas do jeito que vocês
              combinarem — por salário ou meio a meio. O resto continua só seu.
            </p>
            <Button asChild size="lg" variant="leaf" className="mt-8">
              <Link to="/auth" search={{ modo: "cadastro" }}>Criar nossa casa</Link>
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { icon: Home, t: "Casa compartilhada", d: "Aluguel, mercado e contas visíveis para os dois." },
              { icon: HeartHandshake, t: "Divisão justa", d: "Proporcional ao salário ou 50/50, automático." },
              { icon: LockKeyhole, t: "Privacidade", d: "Gastos pessoais e cartões seguem privados." },
              { icon: PiggyBank, t: "Metas do casal", d: "Viagem, reserva, obra — acompanhem juntos." },
            ].map((c) => (
              <div key={c.t} className="rounded-2xl border border-deep-foreground/10 bg-deep-foreground/5 p-5">
                <c.icon className="h-6 w-6 text-leaf" />
                <p className="mt-3 font-semibold">{c.t}</p>
                <p className="mt-1 text-sm text-deep-foreground/70">{c.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="px-5 pb-24">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-4xl font-bold">Comece em 3 passos</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              { icon: User, t: "Crie sua conta", d: "Leva menos de um minuto, com e-mail ou Google." },
              { icon: LineChart, t: "Lance o mês", d: "Salário, contas e cartões — ou importe o extrato." },
              { icon: Users, t: "Convide quem divide a casa", d: "Se quiser, mande o link e organizem juntos." },
            ].map((s, i) => (
              <div key={s.t} className="relative rounded-3xl border border-border bg-card p-7 shadow-soft">
                <span className="font-display text-6xl font-bold text-leaf-soft">0{i + 1}</span>
                <s.icon className="absolute right-7 top-8 h-6 w-6 text-primary" />
                <h3 className="mt-2 text-xl font-bold">{s.t}</h3>
                <p className="mt-2 text-muted-foreground">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="planos" className="grid-paper scroll-mt-20 border-y border-border px-5 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">Planos</p>
          <h2 className="mt-3 text-4xl font-bold md:text-5xl">Simples como deve ser</h2>
          <p className="mt-4 text-muted-foreground">Teste grátis por {TRIAL_DAYS} dias. Pague por mês ou economize no anual.</p>
        </div>
        <div className="mt-12">
          <Pricing />
        </div>
      </section>

      {/* FAQ */}
      <section id="duvidas" className="scroll-mt-20 px-5 py-24">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-center text-4xl font-bold">Dúvidas frequentes</h2>
          <Accordion type="single" collapsible className="mt-10">
            {FAQ.map((f) => (
              <AccordionItem key={f.q} value={f.q}>
                <AccordionTrigger className="text-left text-base font-semibold">{f.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-5 pb-24">
        <div className="mx-auto max-w-6xl rounded-[2rem] bg-gradient-leaf p-10 text-center text-primary-foreground md:p-16">
          <h2 className="text-4xl font-bold md:text-5xl">Seu próximo mês já pode começar organizado.</h2>
          <p className="mx-auto mt-4 max-w-xl text-primary-foreground/85">Crie sua conta e use a Contiva grátis por {TRIAL_DAYS} dias.</p>
          <Button asChild size="lg" variant="deep" className="mt-8">
            <Link to="/auth" search={{ modo: "cadastro" }}>Começar agora</Link>
          </Button>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
