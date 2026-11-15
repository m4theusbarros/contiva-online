import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/site/Logo";

type Details = { client?: { name?: string; redirect_uri?: string }; scope?: string; redirect_url?: string; redirect_to?: string };
type Res = { data: Details | null; error: { message: string } | null };
const oauth = (supabase.auth as unknown as {
  oauth: {
    getAuthorizationDetails(id: string): Promise<Res>;
    approveAuthorization(id: string): Promise<Res>;
    denyAuthorization(id: string): Promise<Res>;
  };
}).oauth;

export const Route = createFileRoute("/.lovable/oauth/consent")({
  ssr: false,
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Conectar app — Contiva" }, { name: "description", content: "Revise a autorização de acesso de um aplicativo à Contiva." }, { property: "og:title", content: "Conectar app — Contiva" }, { property: "og:description", content: "Revise a autorização de acesso de um aplicativo à Contiva." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  validateSearch: (s: Record<string, unknown>) => ({
    authorization_id: typeof s["authorization_id"] === "string" ? s["authorization_id"] : "",
  }),
  beforeLoad: async ({ search, location }) => {
    if (!search.authorization_id) throw new Error("Pedido de autorização inválido.");
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/auth", search: { redirect: location.pathname + location.searchStr } });
  },
  loader: async ({ location }) => {
    const id = new URLSearchParams(location.search).get("authorization_id");
    if (!id) throw new Error("Pedido de autorização inválido.");
    const { data, error } = await oauth.getAuthorizationDetails(id);
    if (error) throw new Error("Esse pedido expirou ou é inválido. Tente conectar de novo.");
    const immediate = data?.redirect_url ?? data?.redirect_to;
    if (immediate && !data?.client) throw redirect({ href: immediate });
    const { data: s } = await supabase.auth.getSession();
    return { details: data, email: s.session?.user.email ?? "" };
  },
  component: Consent,
  errorComponent: ({ error }) => (
    <main className="mx-auto max-w-md p-8 text-center text-sm text-muted-foreground">
      Não foi possível carregar este pedido: {error instanceof Error ? error.message : String(error)}
    </main>
  ),
});

function Consent() {
  const { details, email } = Route.useLoaderData();
  const { authorization_id } = Route.useSearch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const name = details?.client?.name ?? "um aplicativo";

  async function decide(approve: boolean) {
    setBusy(true);
    setError(null);
    const { data, error } = approve
      ? await oauth.approveAuthorization(authorization_id)
      : await oauth.denyAuthorization(authorization_id);
    const target = data?.redirect_url ?? data?.redirect_to;
    if (error || !target) {
      setBusy(false);
      setError(error?.message ?? "Não recebemos o retorno do servidor. Tente de novo.");
      return;
    }
    window.location.href = target;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-sm">
        <Logo />
        <h1 className="mt-6 font-display text-2xl font-bold text-foreground">Conectar {name} à Contiva</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Isso permite que {name} leia suas finanças na Contiva como você ({email}). Suas permissões continuam valendo.
        </p>
        {details?.client?.redirect_uri && (
          <p className="mt-3 break-all text-xs text-muted-foreground">Destino: {details.client.redirect_uri}</p>
        )}
        <ul className="mt-4 list-disc pl-5 text-sm text-muted-foreground">
          <li>Compartilhar seu perfil básico e e-mail</li>
          <li>Ver salários, cartões, contas e metas</li>
        </ul>
        {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
        <div className="mt-6 flex gap-2">
          <Button disabled={busy} onClick={() => decide(true)} className="flex-1">Permitir</Button>
          <Button disabled={busy} variant="outline" onClick={() => decide(false)} className="flex-1">Cancelar conexão</Button>
        </div>
      </div>
    </main>
  );
}
