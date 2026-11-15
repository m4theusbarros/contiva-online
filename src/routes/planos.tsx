import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Pricing } from "@/components/site/Pricing";
import { BUSINESS_PLANS, brl, TRIAL_DAYS } from "@/lib/plans";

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
    <div className="min-h-screen">
      <SiteHeader />
      <section className="grid-paper px-5 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">Planos</p>
          <h1 className="mt-3 text-4xl font-bold md:text-5xl">Planos Contiva</h1>
          <p className="mt-4 text-muted-foreground">
            Escolha sua área. Em Finanças, teste por {TRIAL_DAYS} dias; Restaurante e Hospedagem têm planos próprios.
          </p>
        </div>
        <div className="mx-auto mt-8 grid max-w-4xl gap-4 sm:grid-cols-2">
          <article className="space-y-3 rounded-lg border border-border bg-card p-6"><h2 className="text-xl font-bold">Restaurante</h2><p className="text-sm text-muted-foreground">Cardápio, mesas, pedidos e equipe.</p><p className="font-semibold">{brl(BUSINESS_PLANS.restaurant.monthly)}/mês ou {brl(BUSINESS_PLANS.restaurant.yearly)}/ano</p><Button asChild variant="outline" className="w-full"><Link to="/planos-restaurante">Ver plano Restaurante</Link></Button></article>
          <article className="space-y-3 rounded-lg border border-border bg-card p-6"><h2 className="text-xl font-bold">Hospedagem</h2><p className="text-sm text-muted-foreground">Quartos, reservas, hóspedes e financeiro.</p><p className="font-semibold">{brl(BUSINESS_PLANS.hospitality.monthly)}/mês ou {brl(BUSINESS_PLANS.hospitality.yearly)}/ano</p><Button asChild variant="outline" className="w-full"><Link to="/planos-hospedagem">Ver plano Hospedagem</Link></Button></article>
        </div>
        <div className="mt-12"><h2 className="mb-6 text-center text-2xl font-bold">Finanças · Individual ou Casal</h2>
          <Pricing />
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
