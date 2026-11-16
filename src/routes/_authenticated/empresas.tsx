import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { z } from "zod";

const KINDS = { hospitality: "Hospedagem", restaurant: "Restaurante", business: "Gestão empresarial" } as const;
type Kind = keyof typeof KINDS;
const ROLES: Record<string, string> = { owner: "Dono", manager: "Gerente", finance: "Financeiro", operator: "Operação", viewer: "Leitura" };

export const Route = createFileRoute("/_authenticated/empresas")({
  staticData: { sitemap: false },
  validateSearch: (s) => z.object({ tipo: z.enum(["hospitality", "restaurant", "business"]).optional() }).parse(s),
  head: () => ({
    meta: [
      { title: "Minhas empresas — Contiva" },
      { name: "description", content: "Gerencie suas empresas na Contiva." },
      { property: "og:title", content: "Minhas empresas — Contiva" },
      { property: "og:description", content: "Gerencie suas empresas na Contiva." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Empresas,
});

function Empresas() {
  const { tipo } = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<Kind>(tipo ?? "hospitality");
  const orgs = useQuery({
    queryKey: ["orgs"],
    queryFn: async () => {
      const { data, error } = await supabase.from("organizations").select("id,name,kind,organization_members(role,user_id)").order("created_at");
      if (error) throw error;
      const { data: u } = await supabase.auth.getUser();
      return (data ?? []).map((o) => ({ ...o, myRole: o.organization_members.find((m) => m.user_id === u.user?.id)?.role }));
    },
  });
  const create = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("create_organization", { _name: name.trim(), _kind: kind });
      if (error) throw error;
      return data;
    },
    onSuccess: (id) => { setName(""); toast.success("Empresa criada."); qc.invalidateQueries({ queryKey: ["orgs"] }); if (kind === "hospitality" && id) void navigate({ to: "/hospedagem/$orgId", params: { orgId: id } }); if (kind === "business" && id) void navigate({ to: "/gestao/$orgId", params: { orgId: id } }); if (kind === "restaurant" && id) void navigate({ to: "/restaurante/$orgId", params: { orgId: id } }); },
    onError: () => toast.error("Não foi possível criar a empresa."),
  });

  return (
    <main className="mx-auto max-w-3xl p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{tipo ? KINDS[tipo] : "Minhas empresas"}</h1>
        <div className="flex gap-3"><Button variant="outline" asChild><Link to="/auth">Trocar serviço</Link></Button><Button variant="outline" asChild><Link to="/conta">Minha conta</Link></Button></div>
      </div>
      <section className="space-y-3 border-y py-4">
        <h2 className="font-semibold">Nova empresa</h2>
        <form className="flex flex-col gap-3 sm:flex-row" onSubmit={(e) => { e.preventDefault(); if (name.trim()) create.mutate(); }}>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome da empresa" maxLength={120} aria-label="Nome da empresa" />
          <select className="rounded-md border border-input bg-background px-3 py-2 text-sm" value={kind} onChange={(e) => setKind(e.target.value as Kind)} aria-label="Tipo">
            {Object.entries(KINDS).filter(([k]) => !tipo || k === tipo).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <Button type="submit" disabled={create.isPending || !name.trim()}>Criar</Button>
        </form>
      </section>
      {orgs.isLoading ? <p className="text-muted-foreground">Carregando…</p> : orgs.error ? <p className="text-destructive">Não foi possível carregar.</p> : (
        <ul className="space-y-2">
          {(orgs.data ?? []).length === 0 && <p className="text-muted-foreground">Você ainda não tem empresas.</p>}
          {(orgs.data ?? []).filter(o => !tipo || o.kind === tipo).map((o) => (
            <Card key={o.id} className="p-4 flex flex-wrap justify-between gap-3">
              <div><p className="font-medium">{o.name}</p><p className="text-sm text-muted-foreground">{KINDS[o.kind as Kind]} · {o.organization_members.length} pessoa(s)</p></div>
              <div className="flex items-center gap-3"><Button variant="outline" asChild><Link to="/equipe/$orgId" params={{ orgId: o.id }}>Equipe</Link></Button>{o.kind === "business" && <Button asChild><Link to="/gestao/$orgId" params={{ orgId: o.id }}>Abrir gestão</Link></Button>}<span className="text-sm">{ROLES[o.myRole ?? ""] ?? ""}</span>{o.kind === "hospitality" && <Button asChild><Link to="/hospedagem/$orgId" params={{ orgId: o.id }}>Abrir hospedagem</Link></Button>}{o.kind === "restaurant" && <Button asChild><Link to="/restaurante/$orgId" params={{ orgId: o.id }}>Abrir restaurante</Link></Button>}</div>
            </Card>
          ))}
        </ul>
      )}
    </main>
  );
}
