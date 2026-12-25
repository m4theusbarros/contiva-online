import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { useSession } from "@/hooks/session-context";
import { supabase } from "@/integrations/supabase/client";
import { getPaddleEnvironment } from "@/lib/paddle";
import { subscriptionIsActive } from "@/lib/payment-catalog";
import { SERVICE_NAMES } from "@/lib/services";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/site/Logo";

export const Route = createFileRoute("/checkout-sucesso")({
  staticData: { sitemap: false },
  validateSearch: s => z.object({ servico: z.enum(["finance", "restaurant", "hospitality", "barbershop"]).default("finance") }).parse(s),
  head: () => ({ meta: [{ title: "Confirmação da assinatura — Contiva" }, { name: "description", content: "Confira a liberação da assinatura do serviço contratado na Contiva." }, { property: "og:title", content: "Confirmação da assinatura — Contiva" }, { property: "og:description", content: "Situação da assinatura e acesso ao serviço contratado." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Confirmation,
});
function Confirmation() {
  const { servico } = Route.useSearch();
  const { session, ready } = useSession();
  const result = useQuery({
    queryKey: ["checkout-confirmation", session?.user.id, servico, getPaddleEnvironment()],
    enabled: ready && Boolean(session),
    queryFn: async () => {
      if (!session) return false;
      const products = servico === "finance" ? ["individual_plan", "casal_plan"] : [`${servico}_plan`];
      const r = await supabase.from("subscriptions").select("status,current_period_end").eq("user_id", session.user.id).eq("environment", getPaddleEnvironment()).in("product_id", products);
      if (r.error) throw r.error;
      return r.data.some(s => subscriptionIsActive(s.status, s.current_period_end));
    },
    refetchInterval: query => query.state.data === true ? false : 3000,
  });
  return <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-6 p-6"><Link to="/" aria-label="Contiva, início"><Logo /></Link><h1 className="text-3xl font-bold">{result.data ? "Assinatura liberada" : "Confirmando sua assinatura"}</h1><p className="text-muted-foreground">{result.data ? `${SERVICE_NAMES[servico]} está disponível na sua conta.${servico === "finance" ? " O plano Casal inclui todos os recursos do Individual." : " Os demais serviços permanecem independentes."}` : "A liberação acontece após a confirmação do pagamento. Se ainda não concluiu, volte aos planos; esta página não confirma uma cobrança."}</p>{!ready ? <p>Conferindo conta…</p> : !session ? <Button asChild><Link to="/auth" search={{ redirect: `/checkout-sucesso?servico=${servico}`, servico }}>Entrar para conferir</Link></Button> : result.data ? <Button asChild>{servico === "finance" ? <Link to="/app">Acessar Finanças</Link> : <Link to="/empresas" search={{ tipo: servico }}>Acessar {SERVICE_NAMES[servico]}</Link>}</Button> : <Button variant="outline" onClick={() => void result.refetch()}>Conferir novamente</Button>}{result.isError && <p className="text-destructive">Não foi possível conferir agora. Tente novamente.</p>}<Button asChild variant="outline"><Link to="/conta">Minha conta</Link></Button><Button asChild variant="ghost"><Link to="/planos">Ver planos</Link></Button></main>;
}