import { AccountNavigation } from "@/components/AccountNavigation";
import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Database } from "@/integrations/supabase/types";
import { ACTIONS, AREAS, FULL, permsFromRows, permsSummary, togglePerm, type Perms, type Service } from "@/lib/permissions";
type Role = Database["public"]["Enums"]["org_role"];
type Member = Database["public"]["Tables"]["organization_members"]["Row"];
const names: Record<Role, string> = { owner: "Dono", manager: "Gerente", finance: "Financeiro", operator: "Operação", viewer: "Leitura" };
const opts = (org: string) => queryOptions({ queryKey: ["team", org], queryFn: async () => {
  const [company, role, members, invites, perms] = await Promise.all([supabase.from("organizations").select("name,kind").eq("id", org).single(), supabase.rpc("org_role_of", { _org: org }), supabase.from("organization_members").select("*").eq("org_id", org).order("created_at"), supabase.from("org_invites").select("id,role,expires_at,revoked_at,accepted_at").eq("org_id", org).order("created_at", { ascending: false }), supabase.from("org_member_permissions").select("user_id,area,can_view,can_create,can_edit,can_delete").eq("org_id", org)]);
  for (const r of [company, role, members, invites, perms]) if (r.error) throw r.error;
  return { name: company.data?.name, kind: company.data?.kind, role: role.data, members: members.data ?? [], invites: invites.data ?? [], perms: perms.data ?? [] };
} });
export const Route = createFileRoute("/_authenticated/equipe/$orgId")({ staticData: { sitemap: false }, loader: ({ context, params }) => context.queryClient.ensureQueryData(opts(params.orgId)), head: () => ({ meta: [{ title: "Equipe da empresa — Contiva" }, { name: "description", content: "Integrantes, convites e permissões da sua empresa." }, { property: "og:title", content: "Equipe da empresa — Contiva" }, { property: "og:description", content: "Integrantes, convites e permissões da sua empresa." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }), component: Team });
function Team() {
  const { orgId } = Route.useParams(); const { user } = Route.useRouteContext(); const { data } = useSuspenseQuery(opts(orgId)); const qc = useQueryClient();
  const [role, setRole] = useState<Role>("operator"); const [link, setLink] = useState(""); const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<{ id: string; name: string; phone: string; active: boolean } | null>(null);
  const [matrix, setMatrix] = useState<{ id: string; perms: Perms } | null>(null);
  const manage = data.role === "owner" || data.role === "manager";
  const service: Service | null = data.kind === "hospitality" || data.kind === "restaurant" || data.kind === "barbershop" ? data.kind : null;
  const areas = service ? AREAS[service] : [];
  const label = (m: Member) => m.display_name || (m.user_id === user.id ? "Você" : `Integrante ${m.user_id.slice(0, 8)}`);
  const permsOf = (id: string) => permsFromRows(data.perms.filter(p => p.user_id === id));
  const canManage = (m: Member) => manage && (data.role === "owner" || !["owner", "manager"].includes(m.role));
  async function act(fn: () => PromiseLike<{ error: unknown }>, after?: () => void) { if (busy) return; setBusy(true); try { const r = await fn(); if (r.error) throw r.error; await qc.invalidateQueries({ queryKey: ["team", orgId] }); await qc.invalidateQueries({ queryKey: ["orgs"] }); await qc.invalidateQueries({ queryKey: ["my-perms", orgId] }); after?.(); toast.success("Alteração concluída."); } catch { toast.error("Ação não permitida ou indisponível. O último dono deve permanecer na empresa."); } finally { setBusy(false); } }
  return <main className="account-surface min-h-screen bg-background"><div className="account-workspace"><AccountNavigation current={service ?? "companies"} /><div className="min-w-0 space-y-6 p-5 sm:p-8"><header className="flex flex-wrap justify-between gap-3"><div><p className="text-sm text-muted-foreground">{data.name}</p><h1 className="text-2xl font-bold">Equipe e permissões</h1></div><Button asChild variant="outline"><Link to="/empresas">Minhas empresas</Link></Button></header>
    {manage && <section className="space-y-3 border-y border-border py-5"><h2 className="font-semibold">Convidar integrante</h2><div className="flex flex-wrap gap-3"><select aria-label="Papel do convite" className="rounded-md border border-input bg-background p-2" value={role} onChange={e => setRole(e.target.value as Role)}>{(["operator", "finance", "viewer", ...(data.role === "owner" ? ["manager"] : [])] as Role[]).map(r => <option key={r} value={r}>{names[r]}</option>)}</select><Button disabled={busy} onClick={() => void act(async () => { const r = await supabase.rpc("org_invite_create", { _org: orgId, _role: role }); if (r.data) setLink(`${location.origin}/convite-equipe/${r.data}`); return r; })}>Gerar convite</Button></div>{link && <div className="space-y-2"><input aria-label="Link do convite" readOnly className="w-full rounded-md border border-input bg-background p-2 text-sm" value={link} /><Button variant="outline" onClick={() => void navigator.clipboard.writeText(link).then(() => toast.success("Convite copiado."), () => toast.error("Não foi possível copiar."))}>Copiar convite</Button><p className="text-sm text-muted-foreground">Válido por 7 dias e para uma única pessoa. Depois que a pessoa entrar, ajuste aqui o nome, o telefone e as permissões dela.</p></div>}</section>}
    <section className="space-y-3"><h2 className="font-semibold">Integrantes</h2>
      {data.members.map(m => <article key={m.user_id} className="space-y-3 border-b border-border py-3">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div className="min-w-0"><p className="truncate font-medium">{label(m)}{m.display_name && m.user_id === user.id ? " (você)" : ""}</p><p className="break-words text-sm text-muted-foreground">{[names[m.role], m.phone, m.role === "owner" ? "Acesso total" : service ? permsSummary(permsOf(m.user_id), areas) : ""].filter(Boolean).join(" · ")}</p></div>
          <span className={`shrink-0 rounded-full px-2 py-1 text-xs ${m.active ? "bg-secondary text-secondary-foreground" : "bg-muted text-muted-foreground"}`}>{m.active ? "Ativo" : "Inativo"}</span>
        </div>
        {(canManage(m) || (manage && m.user_id === user.id)) && <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={busy} aria-label={`Editar cadastro de ${label(m)}`} onClick={() => { setMatrix(null); setEditing(editing?.id === m.user_id ? null : { id: m.user_id, name: m.display_name, phone: m.phone, active: m.active }); }}>Editar cadastro</Button>
          {canManage(m) && m.role !== "owner" && m.user_id !== user.id && service && <Button size="sm" variant="outline" disabled={busy} aria-label={`Permissões de ${label(m)}`} onClick={() => { setEditing(null); setMatrix(matrix?.id === m.user_id ? null : { id: m.user_id, perms: permsOf(m.user_id) }); }}>Permissões</Button>}
          {canManage(m) && <><select aria-label={`Perfil de ${label(m)}`} className="rounded-md border border-input bg-background p-2 text-sm" disabled={busy} value={m.role} onChange={e => void act(() => supabase.rpc("set_member_role", { _org: orgId, _user: m.user_id, _role: e.target.value as Role }))}>{(Object.keys(names) as Role[]).filter(r => data.role === "owner" || !["owner", "manager"].includes(r)).map(r => <option key={r} value={r}>{names[r]}</option>)}</select>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => { if (confirm("Remover o acesso deste integrante?")) void act(() => supabase.rpc("remove_member", { _org: orgId, _user: m.user_id })); }}>Remover</Button></>}
        </div>}
        {editing?.id === m.user_id && <form className="grid gap-3 rounded-md bg-muted p-3 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); void act(() => supabase.rpc("set_member_profile", { _org: orgId, _user: m.user_id, _name: editing.name, _phone: editing.phone, _active: editing.active }), () => setEditing(null)); }}>
          <label className="grid gap-1 text-sm">Nome<Input maxLength={120} value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} /></label>
          <label className="grid gap-1 text-sm">Telefone<Input maxLength={40} value={editing.phone} onChange={e => setEditing({ ...editing, phone: e.target.value })} /></label>
          {m.role !== "owner" && m.user_id !== user.id && <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={editing.active} onChange={e => setEditing({ ...editing, active: e.target.checked })} />Ativo — desmarque para suspender o acesso sem remover a pessoa</label>}
          <div className="flex flex-wrap gap-2 sm:col-span-2"><Button size="sm" disabled={busy}>Salvar cadastro</Button><Button type="button" size="sm" variant="outline" onClick={() => setEditing(null)}>Cancelar</Button></div>
        </form>}
        {matrix?.id === m.user_id && <div className="space-y-3 rounded-md bg-muted p-3">
          <p className="text-sm">O perfil <strong>{names[m.role]}</strong> define o máximo que esta pessoa pode fazer. Desmarque abaixo o que ela não deve ver ou alterar.</p>
          <div className="overflow-x-auto"><table className="w-full min-w-[26rem] text-sm"><thead><tr><th className="p-2 text-left font-medium">Área</th>{ACTIONS.map(([a, l]) => <th key={a} className="p-2 text-center font-medium">{l}</th>)}</tr></thead>
            <tbody>{areas.map(area => { const p = matrix.perms[area.id] ?? FULL; return <tr key={area.id} className="border-t border-border"><td className="p-2"><p className="font-medium">{area.label}</p><p className="text-xs text-muted-foreground">{area.hint}</p></td>{ACTIONS.map(([a, l]) => <td key={a} className="p-2 text-center">{area.viewOnly && a !== "view" ? <span className="text-muted-foreground">—</span> : <input type="checkbox" className="h-5 w-5" aria-label={`${l} ${area.label}`} checked={p[a]} onChange={e => setMatrix({ ...matrix, perms: { ...matrix.perms, [area.id]: togglePerm(p, a, e.target.checked) } })} />}</td>)}</tr>; })}</tbody></table></div>
          <div className="flex flex-wrap gap-2"><Button size="sm" disabled={busy} onClick={() => void act(() => supabase.rpc("set_member_permissions", { _org: orgId, _user: m.user_id, _perms: Object.fromEntries(areas.map(a => [a.id, matrix.perms[a.id] ?? FULL])) }), () => setMatrix(null))}>Salvar permissões</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => setMatrix({ ...matrix, perms: {} })}>Liberar tudo do perfil</Button><Button size="sm" variant="outline" onClick={() => setMatrix(null)}>Cancelar</Button></div>
        </div>}
      </article>)}
    </section>
    {manage && <section className="space-y-3"><h2 className="font-semibold">Convites</h2>{!data.invites.length && <p className="text-muted-foreground">Nenhum convite.</p>}{data.invites.map(i => <div key={i.id} className="flex flex-wrap justify-between gap-2 border-b border-border py-3"><span>{names[i.role]} · {i.revoked_at ? "Cancelado" : i.accepted_at ? "Aceito" : new Date(i.expires_at) <= new Date() ? "Vencido" : `Até ${new Date(i.expires_at).toLocaleDateString("pt-BR")}`}</span>{!i.revoked_at && !i.accepted_at && <Button disabled={busy} variant="outline" onClick={() => void act(() => supabase.rpc("org_invite_revoke", { _id: i.id }))}>Cancelar convite</Button>}</div>)}</section>}
  </div></div></main>;
}
