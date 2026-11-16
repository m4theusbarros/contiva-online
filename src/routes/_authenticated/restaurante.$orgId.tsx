import { createFileRoute } from "@tanstack/react-router";
import { Restaurant } from "@/components/restaurant/Restaurant";
import { ServiceAccess } from "@/components/ServiceAccess";
export const Route = createFileRoute("/_authenticated/restaurante/$orgId")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Restaurante — Contiva" },
    { name: "description", content: "Cardápio, mesas e pedidos do seu restaurante na Contiva." },
    { property: "og:title", content: "Restaurante — Contiva" },
    { property: "og:description", content: "Gerencie o cardápio, as mesas e os pedidos da sua empresa." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: RestaurantPage,
});
function RestaurantPage() {
  const { orgId } = Route.useParams();
  return <ServiceAccess org={orgId} service="restaurant"><Restaurant key={orgId} org={orgId} /></ServiceAccess>;
}