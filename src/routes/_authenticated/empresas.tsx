import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { z } from "zod";
import { COMPANY_SERVICES, isCompanyService } from "@/lib/company-services";
import { Pencil, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { getPaddleEnvironment } from "@/lib/paddle";
import { ServiceTrialButton } from "@/components/ServiceTrialButton";
import { AccountNavigation } from "@/components/AccountNavigation";
import { ThemeToggle } from "@/components/ThemeToggle";

const KINDS = COMPANY_SERVICES;
type Kind = keyof typeof KINDS;
const ROLES: Record<string, string> = { owner: "Dono", manager: "Gerente", finance: "Financeiro", operator: "Operação", viewer: "Leitura" };

export const Route = createFileRoute("/_authenticated/empresas")({
  staticData: { sitemap: false },
  validateSearch: (s) => z.object({ tipo: z.preprocess(value => value === "restaurant" || value === "hospitality" || value === "barbershop" ? value : undefined, z.enum(["hospitality", "restaurant", "barbershop"]).optional()) }).parse(s),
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
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [removing, setRemoving] = useState<{ id: string; name: string } | null>(null);
  const [newName, setNewName] = useState("");
  const { user } = Route.useRouteContext();
  const selectedKind = tipo ?? kind;
  const permission = useQuery({
    queryKey: ["company-create-access", user.id, selectedKind, getPaddleEnvironment()],
    queryFn: async () => {
      const [access, entitlement] = await Promise.all([
        supabase.rpc("can_create_organization", { _kind: selectedKind, _env: getPaddleEnvironment() }),
        supabase.from("service_entitlements").select("trial_started_at").eq("user_id", user.id).eq("service", selectedKind).maybeSingle(),
      ]);
      if (access.error) throw access.error;
      if (entitlement.error) throw entitlement.error;
      return { allowed: access.data === true, canStartTrial: !entitlement.data?.trial_started_at };
    },
  });
  const manage = useMutation({
    mutationFn: async (v: { id: string; action: "rename" | "archive"; name?: string }) => {
      const { error } = await supabase.rpc("manage_company", { _org: v.id, _action: v.action, _name: v.name ?? "" });
      if (error) throw error;
    },
    onSuccess: async () => { setEditing(null); setRemoving(null); await qc.invalidateQueries(); toast.success("Empresa atualizada."); },
    onError: () => toast.error("Não foi possível alterar a empresa. Confira sua permissão e tente novamente."),
  });
  const orgs = useQuery({
    queryKey: ["orgs"],
    queryFn: async () => {
      const { data, error } = await supabase.from("organizations").select("id,name,kind,organization_members(role,user_id)").is("archived_at", null).order("created_at");
      if (error) throw error;
      const { data: u } = await supabase.auth.getUser();
      return (data ?? []).filter(o => isCompanyService(o.kind)).map((o) => ({ ...o, myRole: o.organization_members.find((m) => m.user_id === u.user?.id)?.role }));
    },
  });
  const create = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("create_organization", { _name: name.trim(), _kind: selectedKind, _env: getPaddleEnvironment() });
      if (error) throw error;
      return data;
    },
    onSuccess: (id) => { if ((tipo ?? kind) === "barbershop" && id) void navigate({ to: "/barbearia/$orgId", params: { orgId: id } }); setName(""); toast.success("Empresa criada."); qc.invalidateQueries({ queryKey: ["orgs"] }); if ((tipo ?? kind) === "hospitality" && id) void navigate({ to: "/hospedagem/$orgId", params: { orgId: id } }); if ((tipo ?? kind) === "restaurant" && id) void navigate({ to: "/restaurante/$orgId", params: { orgId: id } }); },
    onError: () => { void qc.invalidateQueries({ queryKey: ["company-create-access"] }); toast.error("Não foi possível criar a empresa. Confira seu acesso ao serviço escolhido."); },
  });

  return (
    <main className="account-surface min-h-screen bg-background"><div className="account-workspace"><AccountNavigation current={tipo ?? "companies"} /><div className="min-w-0"><header className="flex items-center justify-between gap-4 border-b border-border px-5 py-5 sm:px-8"><div><p className="mb-1 text-xs font-medium text-muted-foreground">Seu espaço Contiva</p><h1 className="text-2xl font-semibold">{tipo ? KINDS[tipo] : "Minhas empresas"}</h1></div><ThemeToggle /></header><div className="space-y-6 p-5 sm:p-8">
      <section className="space-y-4 rounded-xl border border-border bg-muted/30 p-5">
        <h2 className="font-semibold">Nova empresa</h2>
        <form className="flex flex-col gap-3 sm:flex-row" onSubmit={(e) => { e.preventDefault(); if (permission.data?.allowed && name.trim()) create.mutate(); }}>
          <Input disabled={!permission.data?.allowed} value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome da empresa" maxLength={120} aria-label="Nome da empresa" />
          <select className="rounded-md border border-input bg-background px-3 py-2 text-sm" value={tipo ?? kind} onChange={(e) => setKind(e.target.value as Kind)} aria-label="Tipo">
            {Object.entries(KINDS).filter(([k]) => !tipo || k === tipo).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <Button type="submit" disabled={!permission.data?.allowed || create.isPending || !name.trim()}>Criar</Button>
        </form>
        {permission.isPending ? <p className="text-sm text-muted-foreground">Conferindo acesso…</p> : permission.error ? <p className="text-sm text-destructive">Não foi possível conferir seu acesso.</p> : !permission.data?.allowed && <div className="space-y-3"><p className="text-sm text-muted-foreground">Para criar uma empresa de {KINDS[selectedKind]}, ative o teste grátis ou assine esse serviço.</p><div className="flex flex-wrap gap-2">{permission.data?.canStartTrial && <ServiceTrialButton service={selectedKind} />}<Button variant="outline" asChild><Link to="/planos">Ver planos</Link></Button></div></div>}
      </section>
      {orgs.isLoading ? <p className="text-muted-foreground">Carregando…</p> : orgs.error ? <p className="text-destructive">Não foi possível carregar.</p> : (
        <ul className="space-y-3" aria-label="Suas empresas">
          {(orgs.data ?? []).length === 0 && <p className="text-muted-foreground">Você ainda não tem empresas.</p>}
          {(orgs.data ?? []).filter(o => !tipo || o.kind === tipo).map((o) => (
            <Card key={o.id} className="p-5 flex flex-wrap justify-between gap-4">
              <div><p className="font-medium">{o.name}</p><p className="text-sm text-muted-foreground">{KINDS[o.kind as Kind]} · {o.organization_members.length} pessoa(s)</p></div>
              <div className="flex flex-wrap items-center gap-2"><Button variant="outline" asChild><Link to="/equipe/$orgId" params={{ orgId: o.id }}>Equipe</Link></Button><span className="text-sm">{ROLES[o.myRole ?? ""] ?? ""}</span>{o.kind === "barbershop" && <Button asChild><Link to="/barbearia/$orgId" params={{ orgId: o.id }}>Abrir barbearia</Link></Button>}{o.kind === "hospitality" && <Button asChild><Link to="/hospedagem/$orgId" params={{ orgId: o.id }}>Abrir hospedagem</Link></Button>}{o.kind === "restaurant" && <Button asChild><Link to="/restaurante/$orgId" params={{ orgId: o.id }}>Abrir restaurante</Link></Button>}{["owner", "manager"].includes(o.myRole ?? "") && <Button size="icon" variant="outline" title="Editar empresa" aria-label={`Editar ${o.name}`} onClick={() => { setEditing(o); setNewName(o.name); }}><Pencil size={18} /></Button>}{o.myRole === "owner" && <Button size="icon" variant="outline" title="Apagar empresa" aria-label={`Apagar ${o.name}`} onClick={() => setRemoving(o)}><Trash2 size={18} className="text-destructive" /></Button>}</div>
            </Card>
          ))}
        </ul>
      )}
      <Dialog open={Boolean(editing)} onOpenChange={open => { if (!open && !manage.isPending) setEditing(null); }}><DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-lg"><DialogTitle>Editar empresa</DialogTitle><DialogDescription>Altere o nome sem modificar os registros do serviço.</DialogDescription><form className="grid gap-4" onSubmit={e => { e.preventDefault(); if (editing && newName.trim()) manage.mutate({ id: editing.id, action: "rename", name: newName.trim() }); }}><Input aria-label="Novo nome da empresa" value={newName} onChange={e => setNewName(e.target.value)} maxLength={120} required /><DialogFooter><Button type="button" variant="outline" onClick={() => setEditing(null)} disabled={manage.isPending}>Cancelar</Button><Button disabled={manage.isPending || !newName.trim()}>Salvar nome</Button></DialogFooter></form></DialogContent></Dialog>
      <Dialog open={Boolean(removing)} onOpenChange={open => { if (!open && !manage.isPending) setRemoving(null); }}><DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-lg"><DialogTitle>Apagar empresa?</DialogTitle><DialogDescription>“{removing?.name}” será retirada da lista e não poderá mais ser operada. O histórico será preservado por arquivamento. Isso não cancela sua assinatura.</DialogDescription><DialogFooter><Button variant="outline" disabled={manage.isPending} onClick={() => setRemoving(null)}>Cancelar</Button><Button variant="destructive" disabled={manage.isPending} onClick={() => { if (removing) manage.mutate({ id: removing.id, action: "archive" }); }}>Apagar empresa</Button></DialogFooter></DialogContent></Dialog>
    </div></div></div></main>
  );
}
