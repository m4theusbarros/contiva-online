import { AccountNavigation } from "@/components/AccountNavigation";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ADMIN_SERVICES, accessStatus, readServiceState, statusLabel, type AdminService } from "@/lib/admin";

const ACTIONS: Record<string, string> = { "admin.grant_access": "Liberou", "admin.revoke_access": "Retirou", "admin.extend_trial": "Estendeu o teste de" };
const SERVICE_NAMES: Record<string, string> = { finance: "Finanças", hospitality: "Hospedagem", restaurant: "Restaurante", barbershop: "Barbearia", all: "todos os serviços" };

export const Route = createFileRoute("/_authenticated/admin")({
  staticData: { sitemap: false },
  validateSearch: (s: Record<string, unknown>): { q?: string } => { const q = s["q"]; return typeof q === "string" && q.trim() ? { q: q.trim().slice(0, 120) } : {}; },
  beforeLoad: async ({ context }) => {
    const r = await supabase.rpc("has_role", { _user_id: context.user.id, _role: "admin" });
    if (r.error || r.data !== true) throw redirect({ to: "/conta" });
  },
  head: () => ({ meta: [{ title: "Administração — Contiva" }, { name: "description", content: "Acessos das pessoas na Contiva." }, { property: "og:title", content: "Administração — Contiva" }, { property: "og:description", content: "Acessos das pessoas na Contiva." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Admin,
});

function Admin() {
  const { q } = Route.useSearch(); const navigate = Route.useNavigate(); const qc = useQueryClient();
  const [text, setText] = useState(q ?? ""); const [busy, setBusy] = useState(false);
  const people = useQuery({ queryKey: ["admin", "people", q ?? ""], placeholderData: keepPreviousData, queryFn: async () => { const r = await supabase.rpc("admin_list_users", { _search: q ?? "" }); if (r.error) throw new Error("Não foi possível carregar as pessoas."); return r.data ?? []; } });
  const history = useQuery({ queryKey: ["admin", "history"], queryFn: async () => { const r = await supabase.rpc("admin_history"); if (r.error) throw new Error("Não foi possível carregar o histórico."); return r.data ?? []; } });

  async function run(done: string, action: () => PromiseLike<{ error: unknown }>) {
    if (busy) return; setBusy(true);
    try { const r = await action(); if (r.error) throw new Error(); await qc.invalidateQueries({ queryKey: ["admin"] }); toast.success(done); }
    catch { toast.error("Não foi possível concluir a alteração."); }
    finally { setBusy(false); }
  }
  const setAccess = (user: string, service: AdminService | "all", grant: boolean) => run(grant ? "Acesso liberado." : "Liberação retirada.", () => supabase.rpc("admin_set_access", { _user: user, _service: service, _grant: grant }));
  const extend = (user: string, service: AdminService, days: number) => run(`Teste estendido em ${days} dias.`, () => supabase.rpc("admin_extend_trial", { _user: user, _service: service, _days: days }));

  return <main className="account-surface min-h-screen bg-background"><div className="account-workspace"><AccountNavigation current="admin" admin /><div className="min-w-0 space-y-6 p-5 sm:p-8">
    <header className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold">Administração</h1><div className="flex gap-2"><ThemeToggle /><Button variant="outline" asChild><Link to="/conta">Minha conta</Link></Button></div></header>
    <p className="text-sm text-muted-foreground">Liberar ou retirar acesso aqui não altera cobranças: quem já paga continua sendo cobrado normalmente.</p>
    <form className="flex flex-wrap gap-3" onSubmit={e => { e.preventDefault(); void navigate({ to: ".", search: text.trim() ? { q: text.trim() } : {} }); }}>
      <Input className="min-w-0 flex-1" aria-label="Buscar por nome ou e-mail" placeholder="Buscar por nome ou e-mail" maxLength={120} value={text} onChange={e => setText(e.target.value)} /><Button>Buscar</Button>
    </form>
    <section className="space-y-4" aria-label="Pessoas">
      {people.isPending ? <p className="text-sm text-muted-foreground">Carregando…</p> : people.isError ? <p className="text-sm text-destructive">Não foi possível carregar as pessoas.</p> : people.data.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma pessoa encontrada.</p> : people.data.map(p => {
        const services = p.services && typeof p.services === "object" && !Array.isArray(p.services) ? p.services : {};
        return <article key={p.id} data-testid={`person-${p.email}`} className="space-y-3 rounded-xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h2 className="truncate font-semibold">{p.name || "Sem nome"}</h2><p className="break-all text-sm text-muted-foreground">{p.email} · cadastro em {new Date(p.created_at).toLocaleDateString("pt-BR")}</p></div>
            <div className="flex flex-wrap gap-2"><Button size="sm" disabled={busy} onClick={() => void setAccess(p.id, "all", true)}>Liberar tudo</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => { if (window.confirm(`Retirar todas as liberações de ${p.email}?`)) void setAccess(p.id, "all", false); }}>Retirar tudo</Button></div></div>
          <ul className="divide-y divide-border">{ADMIN_SERVICES.map(([id, label]) => { const state = readServiceState(services[id]); const granted = accessStatus(state) === "liberado";
            return <li key={id} data-testid={`service-${id}`} className="flex flex-wrap items-center justify-between gap-2 py-3"><div><p className="font-medium">{label}</p><p className="text-sm text-muted-foreground">{statusLabel(state)}</p></div>
              <div className="flex flex-wrap gap-2">{granted ? <Button size="sm" variant="outline" disabled={busy} onClick={() => void setAccess(p.id, id, false)}>Retirar</Button> : <Button size="sm" variant="outline" disabled={busy} onClick={() => void setAccess(p.id, id, true)}>Liberar</Button>}
                <Button size="sm" variant="ghost" disabled={busy} onClick={() => void extend(p.id, id, 7)}>+7 dias de teste</Button><Button size="sm" variant="ghost" disabled={busy} onClick={() => void extend(p.id, id, 30)}>+30 dias de teste</Button></div></li>; })}</ul>
        </article>; })}
    </section>
    <section className="space-y-3 border-t border-border pt-6"><h2 className="font-semibold">Histórico de alterações</h2>
      {history.data && history.data.length > 0 ? <ul className="divide-y divide-border text-sm">{history.data.map((h, i) => { const d = h.details && typeof h.details === "object" && !Array.isArray(h.details) ? h.details : {}; const service = SERVICE_NAMES[String(d["service"])] ?? ""; const days = typeof d["days"] === "number" ? ` em ${d["days"]} dias` : "";
        return <li key={i} className="flex flex-wrap justify-between gap-2 py-2"><span>{ACTIONS[h.action] ?? h.action} {service}{days} · <span className="break-all">{h.target_email ?? "conta removida"}</span></span><span className="text-muted-foreground">{new Date(h.at).toLocaleString("pt-BR")}</span></li>; })}</ul> : <p className="text-sm text-muted-foreground">Nenhuma alteração registrada.</p>}
    </section>
  </div></div></main>;
}
