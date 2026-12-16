import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { PlanChoices } from "@/components/site/PlanChoices";
import { TRIAL_DAYS } from "@/lib/plans";

export const Route = createFileRoute("/planos")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Planos e preços — Contiva" },
      { name: "description", content: "Conheça os planos Contiva para Restaurante, Hospedagem e Finanças Individual ou Casal." },
      { property: "og:title", content: "Planos e preços — Contiva" },
      { property: "og:description", content: "Restaurante, Hospedagem ou Finanças Individual e Casal: escolha sua área." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlanosPage,
});

function PlanosPage() {
  return (
    <div className="site-surface min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-5 py-8 sm:py-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">Planos</p>
          <h1 className="mt-3 text-4xl font-bold md:text-5xl">O plano certo para a sua rotina.</h1>
          <p className="mt-4 text-muted-foreground">
            Restaurante, Hospedagem ou Finanças: escolha o serviço que combina com você. Todos com {TRIAL_DAYS} dias grátis.
          </p>
        </div>
        <div className="mt-8"><PlanChoices /></div>
      </main>
      <SiteFooter />
    </div>
  );
}
