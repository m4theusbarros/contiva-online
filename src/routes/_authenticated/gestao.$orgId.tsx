import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/_authenticated/gestao/$orgId")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Escolha seu serviço — Contiva" },
    { name: "description", content: "Acesse Restaurante, Hospedagem ou Barbearia na Contiva." },
    { property: "og:title", content: "Escolha seu serviço — Contiva" },
    { property: "og:description", content: "Acesse Restaurante, Hospedagem ou Barbearia na Contiva." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }),
  component: () => <main className="mx-auto max-w-3xl space-y-5 p-6"><h1 className="text-2xl font-bold">Escolha seu serviço</h1><div className="flex flex-wrap gap-3"><Button asChild><Link to="/empresas" search={{ tipo: "restaurant" }}>Restaurante</Link></Button><Button asChild variant="outline"><Link to="/empresas" search={{ tipo: "hospitality" }}>Hospedagem</Link></Button><Button asChild variant="outline"><Link to="/empresas" search={{tipo:"barbershop"}}>Barbearia</Link></Button></div></main>,
});
