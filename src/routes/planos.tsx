import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Pricing } from "@/components/site/Pricing";
import { TRIAL_DAYS } from "@/lib/plans";

export const Route = createFileRoute("/planos")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Planos e preços — Contiva" },
      { name: "description", content: "Planos Individual e Casal, mensal ou anual, com 7 dias grátis para testar a Contiva." },
      { property: "og:title", content: "Planos e preços — Contiva" },
      { property: "og:description", content: "Individual ou Casal, mensal ou anual. Teste grátis por 7 dias." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlanosPage,
});

function PlanosPage() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <section className="grid-paper px-5 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">Planos</p>
          <h1 className="mt-3 text-4xl font-bold md:text-5xl">Escolha como quer organizar</h1>
          <p className="mt-4 text-muted-foreground">
            Teste tudo por {TRIAL_DAYS} dias, sem compromisso. Depois, escolha o plano que combina com a sua casa.
          </p>
        </div>
        <div className="mt-12">
          <Pricing />
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
