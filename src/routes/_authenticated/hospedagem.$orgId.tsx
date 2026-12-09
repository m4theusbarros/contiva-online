import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Suspense, useMemo, useState, type ReactNode } from "react";
import { ManagementReport } from "@/components/ManagementReport";
import { Pencil, Wallet, LayoutGrid, CalendarDays, Calendar, BedDouble, Users, Sparkles, Receipt, BarChart3, Link2, Building2, CircleUser, Menu as MenuIcon, X, TrendingUp, Target, ClipboardCheck, Coffee } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { businessExpenses, pendingExpenses } from "@/lib/business-finance";
import { CategoryField, ExpenseType, PaymentMethod } from "@/components/BusinessEntryFields";
import { BusinessDashboard } from "@/components/BusinessDashboard";
import { BusinessCashflow, DueAlerts } from "@/components/BusinessCashflow";
import { CompanyLedger } from "@/components/CompanyLedger";
import { ReservationEditor } from "@/components/hospitality/ReservationEditor";
import { HospitalityExtras } from "@/components/hospitality/HospitalityExtras";
import { ServiceAccess } from "@/components/ServiceAccess";
import { CompanyBrand, ContivaSignature } from "@/components/CompanyBrand";
import { BusinessTrends } from "@/components/BusinessTrends";
import { Goals, GoalsSummary, type GoalExtra } from "@/components/Goals";
import { LodgingIndicators } from "@/components/hospitality/LodgingIndicators";
import { LodgingReport } from "@/components/hospitality/LodgingReport";
import { ServiceTopbar } from "@/components/ServiceTopbar";
import { CheckIns, Breakfast } from "@/components/hospitality/CheckIns";
import { can } from "@/lib/permissions";
import { useMyPerms } from "@/lib/use-permissions";
import { canEditReservation } from "@/lib/reservation-actions";
import { expenseSplit, lodgingKpis, maintenanceStats } from "@/lib/hosp-performance";
import { csv, downloadText } from "@/lib/exports";
import { brl, nights, occupancy, resBalance, resTotal, roomNumbers, effectivePayments, roomSharedChanges, roomLabel, stayValid } from "@/lib/hosp";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
const ROOM_ST: Record<string, string> = { available: "Disponível", reserved: "Reservada", occupied: "Ocupada", cleaning: "Em limpeza", maintenance: "Em manutenção", blocked: "Bloqueada" };
const RES_ST: Record<string, string> = { booked: "Reservada", checked_in: "Hospedado", checked_out: "Finalizada", cancelled: "Cancelada" };
const CHARGE_CATS = ["Restaurante", "Bebidas", "Frigobar", "Lavanderia", "Serviços", "Produtos", "Outros"];
const today = () => new Date().toISOString().slice(0, 10);
const localDay = () => new Date().toLocaleDateString("sv-SE");
const TAB_TITLES: Record<string, string> = { painel: "Painel", reservas: "Reservas", checkins: "Check-ins", cafe: "Café da manhã", calendario: "Calendário", quartos: "Quartos", hospedes: "Hóspedes", limpeza: "Limpeza e manutenção", financeiro: "Recebimentos", "painel-financeiro": "Painel financeiro", caixa: "Fluxo de caixa", contas: "Contas e contatos", indicadores: "Indicadores", metas: "Metas", relatorios: "Relatórios", extras: "Pré-check-in e bloqueios" };
const addDays = (s: string, n: number) => { const d = new Date(s + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const ERR: Record<string, string> = { hosp_no_overlap: "Esse quarto já está reservado nesse período e horário.", price_forbidden: "Somente proprietário ou gerente pode ajustar diária, desconto ou taxas.", forbidden: "Seu papel não permite essa ação.", invalid_status: "Essa ação não vale para o status atual.", already_corrected: "Esse lançamento já foi corrigido. Atualize a página.", invalid_payment: "Confira valor, taxa, forma e data do pagamento." };
const errMsg = (e: { message?: string; code?: string } | null) => { const m = e?.message ?? ""; for (const k in ERR) if (m.includes(k)) return ERR[k]; if (e?.code === "42501" || m.includes("row-level")) return ERR["forbidden"]; return "Não foi possível salvar."; };

export const Route = createFileRoute("/_authenticated/hospedagem/$orgId")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Hospedagem — Contiva" }, { name: "description", content: "Quartos, reservas, hóspedes e financeiro da sua hospedagem." },
    { property: "og:title", content: "Hospedagem — Contiva" }, { property: "og:description", content: "Quartos, reservas, hóspedes e financeiro da sua hospedagem." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }),
  component: HospitalityPage,
});

function HospitalityPage() {
  const { orgId } = Route.useParams();
  return <ServiceAccess org={orgId} service="hospitality"><Hosp /></ServiceAccess>;
}

type Row = any; // eslint-disable-line @typescript-eslint/no-explicit-any

function useHosp(org: string) {
  return useQuery({
    queryKey: ["hosp", org],
    queryFn: async () => {
      const t = ["hosp_rooms", "hosp_rates", "hosp_guests", "hosp_reservations", "hosp_charges", "hosp_payments", "hosp_expenses", "hosp_tasks", "hosp_payment_corrections", "biz_entries"];
      const rs = await Promise.all([db.from("organizations").select("name").eq("id", org).single(), ...t.map((x) => db.from(x).select("*").eq("org_id", org))]);
      const role = await supabase.rpc("org_role_of", { _org: org });
      const [o, rooms, rates, guests, res, charges, pays, exps, tasks, corrections, entries] = rs;
      const failed = rs.find((result, i) => i !== 3 && result.error);
      if (failed) throw failed.error;
      return { name: o.data.name as string, role: (role.data ?? null) as string | null, rooms: (rooms.data ?? []) as Row[], rates: (rates.data ?? []) as Row[], guests: (guests.data ?? []) as Row[], guestsHidden: !!guests.error,
        res: (res.data ?? []) as Row[], charges: (charges.data ?? []) as Row[], pays: effectivePayments((pays.data ?? []) as Row[], corrections.data ?? []), payHistory: (pays.data ?? []) as Row[], corrections: (corrections.data ?? []) as Row[], entries: (entries.data ?? []) as Row[], exps: [...(exps.data ?? []), ...businessExpenses(entries.data ?? [])] as Row[], tasks: (tasks.data ?? []) as Row[] };
    },
  });
}

function Hosp() {
  const { orgId } = Route.useParams();
  const q = useHosp(orgId);
  const qc = useQueryClient();
  const [tab, setTab] = useState("painel");
  const [mobileOpen, setMobileOpen] = useState(false);
  const perms = useMyPerms(orgId);
  const see = (area: string) => can(perms, area);
  const reload = () => { void qc.invalidateQueries({ queryKey: ["hosp", orgId] }); void qc.invalidateQueries({ queryKey: ["business-cashflow", orgId] }); };
  if (q.isLoading) return <main className="p-6 text-muted-foreground">Carregando…</main>;
  if (q.error || !q.data) return <main className="space-y-4 p-6"><p className="text-destructive">Não foi possível abrir esta hospedagem. Confira se ela pertence à sua conta.</p><Button onClick={() => void q.refetch()}>Tentar novamente</Button><Button variant="outline" asChild><Link to="/empresas">Minhas empresas</Link></Button></main>;
  const d = q.data;
  const p = { d, org: orgId, reload };
  const finance = ["owner", "manager", "finance", "viewer"].includes(d.role ?? "") && see("relatorios"), manage = d.role === "owner" || d.role === "manager";
  const chargeBy = (id: string) => d.charges.filter((c) => c.reservation_id === id).reduce((s, c) => s + Number(c.amount), 0);
  const events = d.res.filter((r) => r.status !== "cancelled").map((r) => ({ date: r.check_in as string, amount: resTotal(r as never, chargeBy(r.id)) }));
  const extra: GoalExtra = (metric, from, to) => { if (!["occupancy", "adr", "revpar"].includes(metric)) return null; const k = lodgingKpis(d.res as never, d.rooms.length, from, addDays(to, 1)); return metric === "occupancy" ? Math.round(k.occupancy * 1000) / 10 : metric === "adr" ? k.adr : k.revpar; };
  return (
    <main className="business-surface">
      <Tabs value={tab} onValueChange={value => { setTab(value); setMobileOpen(false); }} className="biz-layout">
        <aside className={`biz-side${mobileOpen ? " is-open" : ""}`}>
          <CompanyBrand org={orgId} name={d.name} service="Hospedagem" />
          <Button type="button" variant="ghost" className="biz-mobile-toggle" aria-expanded={mobileOpen} aria-label={mobileOpen ? "Fechar menu" : "Abrir menu"} onClick={() => setMobileOpen(!mobileOpen)}>{mobileOpen ? <X /> : <MenuIcon />}Menu</Button>
          <p className="biz-section">Operação</p>
          <TabsList className="biz-nav">
            {([["painel", "Painel", LayoutGrid, ""], ["reservas", "Reservas", CalendarDays, "reservas"], ["checkins", "Check-ins", ClipboardCheck, "reservas"], ["cafe", "Café da manhã", Coffee, "reservas"], ["calendario", "Calendário", Calendar, "reservas"], ["quartos", "Quartos", BedDouble, "quartos"], ["hospedes", "Hóspedes", Users, "hospedes"], ["limpeza", "Limpeza e manutenção", Sparkles, "limpeza"]] as const).filter(x => !x[3] || see(x[3])).map(([v, l, Icon]) => <TabsTrigger key={v} value={v}><Icon className="h-4 w-4" />{l}</TabsTrigger>)}
          </TabsList>
          <p className="biz-section">Financeiro</p>
          <TabsList className="biz-nav">
            {([...(see("financeiro") ? [["financeiro", "Recebimentos", Wallet], ["painel-financeiro", "Painel financeiro", BarChart3], ["caixa", "Fluxo de caixa", Wallet], ["contas", "Contas e contatos", Receipt]] as const : []), ...(finance ? [["indicadores", "Indicadores", TrendingUp]] as const : []), ...(finance && see("metas") ? [["metas", "Metas", Target]] as const : []), ...(see("relatorios") ? [["relatorios", "Relatórios", BarChart3]] as const : [])] as const).map(([v, l, Icon]) => <TabsTrigger key={v} value={v}><Icon className="h-4 w-4" />{l}</TabsTrigger>)}
          </TabsList>
          <p className="biz-section">Ferramentas</p>
          <TabsList className="biz-nav">
            {see("reservas") && <TabsTrigger value="extras"><Link2 className="h-4 w-4" />Pré-check-in e bloqueios</TabsTrigger>}
          </TabsList>
          <p className="biz-section">Ajustes</p>
          <div className="biz-side-links">
            <Link to="/empresas" search={{ tipo: "hospitality" }}><Building2 className="h-4 w-4" />Minhas hospedagens</Link>
            {manage && <Link to="/equipe/$orgId" params={{ orgId }}><Users className="h-4 w-4" />Equipe e permissões</Link>}
            <Link to="/conta"><CircleUser className="h-4 w-4" />Minha conta</Link>
          </div>
          <ContivaSignature />
        </aside>
        <div className="biz-content">
          <ServiceTopbar service="hospitality" title={TAB_TITLES[tab] ?? d.name} pending={see("reservas") ? d.res.filter(r => r.status === "booked" && r.check_in <= localDay()).length : 0} pendingLabel="Chegadas para hoje e atrasadas" onPending={() => setTab("checkins")} action={see("reservas") && can(perms, "reservas", "create") ? { label: "Nova reserva", onClick: () => setTab("reservas") } : undefined} />
        <TabsContent value="painel"><DueAlerts org={orgId} service="hospitality" onAccounts={()=>setTab("contas")} />{finance && see("metas") && <GoalsSummary org={orgId} service="hospitality" events={events} extra={extra} onOpen={()=>setTab("metas")} />}<section className="space-y-5 border-b border-border py-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Hoje na hospedagem</h2><p className="text-sm text-muted-foreground">{new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</p></div><Button onClick={() => setTab("reservas")}>Nova reserva</Button></div><div className="grid gap-3 sm:grid-cols-3">{[["Chegadas", d.res.filter(r => r.check_in === today() && r.status === "booked"), "checkins"], ["Saídas", d.res.filter(r => r.check_out === today() && r.status === "checked_in"), "reservas"], ["Limpeza pendente", d.tasks.filter(t => t.kind === "cleaning" && t.status !== "done"), "limpeza"]].map(([label, rows, target]) => <Button key={String(label)} variant="outline" className="h-auto justify-between p-4" onClick={() => setTab(String(target))}><span>{String(label)}</span><strong className="text-2xl">{Array.isArray(rows) ? rows.length : 0}</strong></Button>)}</div><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setTab("calendario")}>Calendário de ocupação</Button><Button variant="outline" onClick={() => setTab("quartos")}>Quartos</Button><Button variant="outline" onClick={() => setTab("hospedes")}>Hóspedes</Button><Button variant="outline" onClick={() => setTab("financeiro")}>Recebimentos</Button></div></section><section className="grid gap-8 border-b border-border py-6 md:grid-cols-2"><div><h2 className="mb-4 text-lg font-bold">Próximas chegadas</h2>{d.res.filter(r=>r.status==="booked" && r.check_in>=today()).sort((a,b)=>a.check_in.localeCompare(b.check_in)).slice(0,5).map(r=><div key={r.id} className="flex flex-wrap justify-between gap-2 border-b border-border py-3 text-sm"><div><p className="font-medium">{d.guests.find(g=>g.id===r.guest_id)?.full_name ?? "Hóspede"}</p><p className="text-muted-foreground">{d.rooms.find(q=>q.id===r.room_id)?.name} · {r.check_in.split("-").reverse().join("/")}</p></div><Button size="sm" variant="outline" onClick={()=>setTab("reservas")}>Ver reserva</Button></div>)}{!d.res.some(r=>r.status==="booked" && r.check_in>=today())&&<p className="text-sm text-muted-foreground">Nenhuma chegada programada.</p>}</div><div><h2 className="mb-4 text-lg font-bold">Disponibilidade agora</h2><dl className="grid grid-cols-2 gap-4">{[["Prontos para receber",d.rooms.filter(r=>r.status==="available").length],["Ocupados",d.rooms.filter(r=>r.status==="occupied").length],["Em limpeza",d.rooms.filter(r=>r.status==="cleaning").length],["Manutenção ou bloqueio",d.rooms.filter(r=>["maintenance","blocked"].includes(r.status)).length]].map(([label,value])=><div key={String(label)} className="border-l-2 border-primary pl-3"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="text-2xl font-bold">{value}</dd></div>)}</dl><Button className="mt-5" variant="outline" onClick={()=>setTab("calendario")}>Abrir calendário</Button></div></section><Painel {...p} /></TabsContent>
        <TabsContent value="reservas"><Reservas {...p} /></TabsContent>
        <TabsContent value="checkins"><CheckIns org={orgId} res={d.res} rooms={d.rooms} guests={d.guests} role={d.role} perms={perms} reload={reload} /></TabsContent>
        <TabsContent value="cafe"><Breakfast org={orgId} res={d.res} rooms={d.rooms} guests={d.guests} role={d.role} perms={perms} reload={reload} /></TabsContent>
        <TabsContent value="calendario"><Calendario {...p} /></TabsContent>
        <TabsContent value="quartos"><Quartos {...p} /></TabsContent>
        <TabsContent value="hospedes"><Hospedes {...p} /></TabsContent>
        <TabsContent value="limpeza"><Limpeza {...p} /></TabsContent>
        <TabsContent value="financeiro"><Financeiro {...p} /></TabsContent>
        <TabsContent value="painel-financeiro"><BusinessDashboard org={orgId} service="hospitality" onCashflow={()=>setTab("caixa")} /></TabsContent>
        <TabsContent value="caixa"><BusinessCashflow org={orgId} service="hospitality" onAccounts={()=>setTab("contas")} /></TabsContent>
        <TabsContent value="contas"><CompanyLedger org={orgId} /></TabsContent>
        <TabsContent value="relatorios">{finance && <LodgingReport org={orgId} name={d.name} res={d.res as never} rooms={d.rooms.length} events={events} extra={extra} />}<Suspense fallback={<p className="text-sm text-muted-foreground">Carregando relatório…</p>}><ManagementReport org={orgId} service="hospitality" name={d.name} /></Suspense><Relatorios {...p} /></TabsContent>
        {finance && <TabsContent value="indicadores"><LodgingIndicators res={d.res as never} rooms={d.rooms.length} /><BusinessTrends org={orgId} service="hospitality" events={events} countLabel="Reservas" /></TabsContent>}
        {finance && <TabsContent value="metas"><Goals org={orgId} service="hospitality" canManage={manage} events={events} extra={extra} /></TabsContent>}
        <TabsContent value="extras"><HospitalityExtras org={orgId} /></TabsContent>
        </div>
      </Tabs>
    </main>
  );
}
type P = { d: NonNullable<ReturnType<typeof useHosp>["data"]>; org: string; reload: () => void };

const Stat = ({ l, v, onClick }: { l: string; v: ReactNode; onClick?: () => void }) => onClick ? <Button variant="outline" aria-label={`Ver ${l}`} className="h-full min-h-24 min-w-0 flex-col items-start justify-center whitespace-normal p-3 text-left" onClick={onClick}><span className="text-xs text-muted-foreground">{l}</span><span className="text-lg font-semibold">{v}</span></Button> : <Card className="p-3"><p className="text-xs text-muted-foreground">{l}</p><p className="text-lg font-semibold">{v}</p></Card>;
const Field = ({ l, children }: { l: string; children: ReactNode }) => <label className="flex flex-col gap-1 text-xs text-muted-foreground">{l}{children}</label>;
const Sel = (props: React.SelectHTMLAttributes<HTMLSelectElement>) => <select {...props} className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground" />;
const Bars = ({ items }: { items: [string, number][] }) => { const max = Math.max(1, ...items.map((i) => i[1])); return (
  <div className="space-y-1">{items.map(([k, v]) => <div key={k} className="flex items-center gap-2 text-xs"><span className="w-28 truncate">{k}</span><div className="h-3 flex-1 rounded bg-muted"><div className="h-3 rounded bg-primary" style={{ width: `${(v / max) * 100}%` }} /></div><span className="w-24 text-right">{brl(v)}</span></div>)}</div>); };

function money(d: P["d"]) {
  const chargeBy = (id: string) => d.charges.filter((c) => c.reservation_id === id).reduce((s, c) => s + Number(c.amount), 0);
  const total = (r: Row) => resTotal(r as never, chargeBy(r.id));
  const paysOf = (id: string) => d.pays.filter((p) => p.reservation_id === id) as { kind: string; amount: number }[];
  return { chargeBy, total, paysOf, balance: (r: Row) => resBalance(r.status === "cancelled" ? 0 : total(r), paysOf(r.id)) };
}
const inRange = (iso: string, a: string, b: string) => iso.slice(0, 10) >= a && iso.slice(0, 10) <= b;
function Period({ a, b, set }: { a: string; b: string; set: (a: string, b: string) => void }) {
  return <div className="flex flex-wrap items-end gap-2">
    <Field l="De"><Input type="date" value={a} onChange={(e) => set(e.target.value, b)} /></Field>
    <Field l="Até"><Input type="date" value={b} onChange={(e) => set(a, e.target.value)} /></Field>
    {[["Hoje", 0], ["7 dias", 6], ["30 dias", 29]].map(([l, n]) => <Button key={l} size="sm" variant="outline" onClick={() => set(addDays(today(), -(n as number)), today())}>{l}</Button>)}
  </div>;
}

function Painel({ d }: P) {
  const [a, setA] = useState(addDays(today(), -29)); const [b, setB] = useState(today());
  const m = money(d); const t = today();
  const sumPays = (x: string, y: string) => d.pays.filter((p) => inRange(p.paid_at, x, y)).reduce((s, p) => s + (p.kind === "refund" ? -1 : 1) * Number(p.amount), 0);
  const active = d.res.filter((r) => r.status !== "cancelled");
  const st = (s: string) => d.rooms.filter((r) => r.status === s).length;
  const closed = active.filter((r) => inRange(r.check_in, a, b));
  const ticket = closed.length ? closed.reduce((s, r) => s + m.total(r), 0) / closed.length : 0;
  const revenue = sumPays(a, b);
  return <div className="space-y-4">
    <Period a={a} b={b} set={(x, y) => { setA(x); setB(y); }} />
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <Stat l="Total de quartos" v={d.rooms.length} /><Stat l="Ocupados" v={st("occupied")} /><Stat l="Disponíveis" v={st("available")} /><Stat l="Em manutenção" v={st("maintenance")} />
      <Stat l="Taxa de ocupação (período)" v={`${Math.round(occupancy(d.res as never, d.rooms.length, a, addDays(b, 1)) * 100)}%`} />
      <Stat l="Reservas feitas hoje" v={d.res.filter((r) => r.created_at.slice(0, 10) === t).length} />
      <Stat l="Check-ins previstos hoje" v={active.filter((r) => r.check_in === t && r.status === "booked").length} />
      <Stat l="Check-outs previstos hoje" v={active.filter((r) => r.check_out === t && r.status === "checked_in").length} />
      <Stat l="Receita hoje" v={brl(sumPays(t, t))} /><Stat l="Receita 7 dias" v={brl(sumPays(addDays(t, -6), t))} /><Stat l="Receita 30 dias" v={brl(sumPays(addDays(t, -29), t))} />
      <Stat l="Receita no período" v={brl(revenue)} />
      <Stat l="Receita por quarto" v={brl(d.rooms.length ? revenue / d.rooms.length : 0)} /><Stat l="Canceladas no período" v={d.res.filter((r) => r.status === "cancelled" && inRange(r.check_in, a, b)).length} />
      <Stat l="Ticket médio" v={brl(ticket)} />
    </div>
    <Card className="p-4"><h3 className="mb-2 font-semibold">Receita por dia (pagamentos recebidos)</h3>
      <Bars items={Array.from({ length: Math.min(31, nights(a, addDays(b, 1))) }, (_, i) => { const x = addDays(b, -i); return [x.slice(8, 10) + "/" + x.slice(5, 7), sumPays(x, x)] as [string, number]; }).reverse()} />
    </Card>
  </div>;
}

function Reservas({ d, org, reload }: P) {
  const [editing, setEditing] = useState<Row | null>(null);
  const perms = useMyPerms(org);
  const canEdit = ["owner", "manager", "operator"].includes(d.role ?? "") && can(perms, "reservas", "edit");
  const m = money(d);
  const [f, setF] = useState({ room_id: "", guest_id: "", check_in: today(), check_out: addDays(today(), 1), check_in_time:"14:00",check_out_time:"12:00", adults: 1, children: 0, daily_rate: "", discount: 0, fees: 0, payment_method: "", notes: "" });
  const [open, setOpen] = useState<string | null>(null);
  const [customRate, setCustomRate] = useState(false);
  const roleQ = useQuery({ queryKey: ["hosp-role", org], queryFn: async () => { const r = await db.rpc("org_role_of", { _org: org }); if (r.error) throw r.error; return r.data as string | null; } });
  const canPrice = roleQ.data === "owner" || roleQ.data === "manager";
  const rateFor = (room: string, date: string) => { const r = d.rates.find((x) => x.room_id === room && x.starts_on <= date && x.ends_on >= date); return r ? Number(r.rate) : Number(d.rooms.find((x) => x.id === room)?.base_rate ?? 0); };
  const rate = !canPrice || f.daily_rate === "" ? rateFor(f.room_id, f.check_in) : Number(f.daily_rate);
  const discount = canPrice ? f.discount : 0;
  const save = async () => {
    if (!f.room_id || !f.guest_id) { toast.error("Escolha o quarto e o hóspede."); return; }
    if (!stayValid(f)) { toast.error("A saída deve ser depois da entrada, incluindo os horários."); return; }
    const room = d.rooms.find((x) => x.id === f.room_id);
    if (!room) { toast.error("Escolha um quarto cadastrado."); return; }
    if (f.adults + f.children > room.max_guests) { toast.error(`Esse quarto aceita até ${room.max_guests} hóspedes.`); return; }
    const { error } = await db.from("hosp_reservations").insert({ ...f, org_id: org, daily_rate: rate, discount });
    if (error) { toast.error(errMsg(error)); return; }
    toast.success("Reserva criada."); reload();
  };
  const act = async (fn: () => Promise<{ error: unknown }>, ok: string) => { const { error } = await fn(); if (error) toast.error(errMsg(error as never)); else { toast.success(ok); reload(); } };
  const guest = (id: string) => d.guests.find((g) => g.id === id)?.full_name ?? "Hóspede";
  const room = (id: string) => d.rooms.find((g) => g.id === id)?.name ?? "";
  const list = [...d.res].sort((x, y) => (y.check_in as string).localeCompare(x.check_in));
  return <div className="space-y-4">
    <Card className="space-y-3 p-4"><h3 className="font-semibold">Nova reserva</h3>
      {d.rooms.length === 0 || d.guests.length === 0 ? <p className="text-sm text-muted-foreground">Cadastre primeiro um quarto e um hóspede.</p> : <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Field l="Quarto"><Sel aria-label="Quarto" value={f.room_id} onChange={(e) => { setCustomRate(false); setF({ ...f, room_id: e.target.value, daily_rate: "" }); }}><option value="">Escolha</option>{d.rooms.map((r) => <option key={r.id} value={r.id}>{roomLabel(r)}</option>)}</Sel></Field>
        <Field l="Hóspede"><Sel aria-label="Hóspede" value={f.guest_id} onChange={(e) => setF({ ...f, guest_id: e.target.value })}><option value="">Escolha</option>{d.guests.map((g) => <option key={g.id} value={g.id}>{g.full_name}</option>)}</Sel></Field>
        <Field l="Entrada"><Input type="date" value={f.check_in} onChange={(e) => setF({ ...f, check_in: e.target.value })} /></Field>
        <Field l="Saída"><Input type="date" value={f.check_out} onChange={(e) => setF({ ...f, check_out: e.target.value })} /></Field>
        <Field l="Horário de entrada"><Input type="time" value={f.check_in_time} onChange={e=>setF({...f,check_in_time:e.target.value})}/></Field>
        <Field l="Horário de saída"><Input type="time" value={f.check_out_time} onChange={e=>setF({...f,check_out_time:e.target.value})}/></Field>
        <Field l="Adultos"><Input type="number" min={1} value={f.adults} onChange={(e) => setF({ ...f, adults: +e.target.value })} /></Field>
        <Field l="Crianças"><Input type="number" min={0} value={f.children} onChange={(e) => setF({ ...f, children: +e.target.value })} /></Field>
        <Field l="Diária (R$)"><Input aria-label="Diária (R$)" readOnly={!customRate} type="number" min={0} step="0.01" value={f.room_id ? (f.daily_rate === "" ? rate : f.daily_rate) : ""} onChange={(e) => setF({ ...f, daily_rate: e.target.value })} />{canPrice && <Button type="button" variant="outline" size="sm" disabled={!f.room_id} onClick={()=>{setCustomRate(!customRate);setF({...f,daily_rate:""});}}>{customRate ? "Usar preço do quarto" : "Ajustar diária"}</Button>}</Field>
        {canPrice && <Field l="Desconto (R$)"><Input type="number" min={0} step="0.01" value={f.discount} onChange={(e) => setF({ ...f, discount: +e.target.value })} /></Field>}
        <Field l="Taxas adicionais (R$)"><Input type="number" min={0} step="0.01" value={f.fees} onChange={(e) => setF({ ...f, fees: +e.target.value })} /></Field>
        <Field l="Forma de pagamento"><Input value={f.payment_method} onChange={(e) => setF({ ...f, payment_method: e.target.value })} placeholder="Pix, cartão…" /></Field>
        <Field l="Observações"><Input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
      </div>
      <div className="flex items-center justify-between"><p className="text-sm">{nights(f.check_in, f.check_out)} diária(s) · Total {brl(nights(f.check_in, f.check_out) * rate - discount + f.fees)}</p><Button onClick={save}>Salvar reserva</Button></div></>}
    </Card>
    <div className="space-y-2">{list.map((r) => { const tot = m.total(r); const bal = m.balance(r); return <Card key={r.id} className="p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><p className="font-medium">{guest(r.guest_id)} · {room(r.room_id)}</p><p className="text-xs text-muted-foreground">{r.check_in.split("-").reverse().join("/")} às {(r.check_in_time??"14:00").slice(0,5)} → {r.check_out.split("-").reverse().join("/")} às {(r.check_out_time??"12:00").slice(0,5)} · {r.adults} adulto(s), {r.children} criança(s) · {RES_ST[r.status]}</p></div>
        <div className="text-right text-sm"><p>Total {brl(tot)}</p><p className={bal > 0.004 ? "text-destructive" : "text-muted-foreground"}>Saldo {brl(bal)}</p></div>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {canEdit && ["booked", "checked_in"].includes(r.status) && <Button size="sm" variant="outline" onClick={() => setEditing(r)}><Pencil className="h-4 w-4" />Editar reserva</Button>}
        {r.status === "booked" && <Button size="sm" onClick={() => act(() => db.rpc("hosp_check_in", { _res: r.id }), "Check-in feito.")}>Fazer check-in</Button>}
        {r.status === "checked_in" && <Button size="sm" onClick={() => { if (bal > 0.004 && !confirm(`Ainda há ${brl(bal)} pendente. Fazer check-out mesmo assim?`)) return; act(() => db.rpc("hosp_check_out", { _res: r.id }), "Check-out feito; quarto enviado para limpeza."); }}>Fazer check-out</Button>}
        {r.status === "booked" && <Button size="sm" variant="outline" onClick={() => confirm("Cancelar esta reserva?") && act(() => db.from("hosp_reservations").update({ status: "cancelled", cancelled_at: new Date().toISOString() }).eq("id", r.id), "Reserva cancelada.")}>Cancelar</Button>}
        <Button aria-expanded={open === r.id} className="h-10" onClick={() => setOpen(open === r.id ? null : r.id)}><Wallet className="h-4 w-4" />{open === r.id ? "Fechar conta" : "Conta do hóspede"}</Button>
      </div>
      {open === r.id && <Conta r={r} d={d} org={org} reload={reload} />}
    </Card>; })}</div>
    {editing && <ReservationEditor key={editing.id} reservation={editing} rooms={d.rooms} guestName={guest(editing.guest_id)} org={org} role={d.role} onClose={() => setEditing(null)} onSaved={reload} />}
  </div>;
}

function Conta({ r, d, org, reload }: P & { r: Row }) {
  const [c, setC] = useState({ category: "Frigobar", description: "", amount: "" });
  const [p, setP] = useState({ kind: "payment", method: r.payment_method || "Pix", amount: money(d).balance(r) > 0 ? money(d).balance(r).toFixed(2) : "", fee: "" });
  const [editing, setEditing] = useState<Row | null>(null);
  const [saving, setSaving] = useState(false);
  const [edit, setEdit] = useState({ method: "", amount: "", fee: "", paid_at: "" });
  const [history, setHistory] = useState(false);
  const correct = async () => {
    if (!editing || saving) return;
    if (!(Number(edit.amount) > 0) || Number(edit.fee) < 0 || !edit.method.trim() || !edit.paid_at) { toast.error("Confira valor, taxa, forma e data."); return; }
    setSaving(true);
    try {
      const result = await db.rpc("hosp_correct_payment", { _payment: editing.id, _method: edit.method, _amount: Number(edit.amount), _fee: Number(edit.fee), _paid_at: edit.paid_at === editing.paid_at.slice(0,10) ? editing.paid_at : new Date(edit.paid_at + "T12:00:00").toISOString() });
      if (result.error) { toast.error(errMsg(result.error)); return; }
      toast.success("Pagamento corrigido; histórico preservado."); setEditing(null); reload();
    } finally { setSaving(false); }
  };
  const charges = d.charges.filter((x) => x.reservation_id === r.id); const pays = d.pays.filter((x) => x.reservation_id === r.id);
  const add = async (t: string, v: Row) => { if (saving) return false; setSaving(true); try { const { error } = await db.from(t).insert({ ...v, org_id: org, reservation_id: r.id }); if (error) { toast.error(errMsg(error)); return false; } toast.success("Lançado."); reload(); return true; } finally { setSaving(false); } };
  return <div className="mt-3 grid gap-3 border-t pt-3 sm:grid-cols-2">
    <div className="space-y-2"><p className="text-sm font-semibold">Consumos · {nights(r.check_in, r.check_out)} diária(s) de {brl(Number(r.daily_rate))}</p>
      {charges.map((x) => <p key={x.id} className="text-xs">{x.category} — {x.description} · {brl(Number(x.amount))}</p>)}
      {r.status !== "cancelled" && r.status !== "checked_out" && <div className="flex flex-wrap gap-1">
        <Sel value={c.category} onChange={(e) => setC({ ...c, category: e.target.value })}>{CHARGE_CATS.map((x) => <option key={x}>{x}</option>)}</Sel>
        <Input className="w-32" placeholder="Descrição" value={c.description} onChange={(e) => setC({ ...c, description: e.target.value })} />
        <Input className="w-24" type="number" step="0.01" placeholder="R$" value={c.amount} onChange={(e) => setC({ ...c, amount: e.target.value })} />
        <Button size="sm" disabled={saving} onClick={() => +c.amount > 0 && add("hosp_charges", { ...c, amount: +c.amount }).then(ok => { if (ok) setC({ ...c, description: "", amount: "" }); })}>Lançar</Button></div>}
    </div>
    <div className="space-y-2"><p className="text-sm font-semibold">Pagamentos e estornos</p>
      {pays.map((x) => <div key={x.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-2"><p className="text-sm">{x.kind === "refund" ? "Estorno" : "Pagamento"} · {x.method} · {brl(Number(x.amount))}{Number(x.fee) ? ` (taxa ${brl(Number(x.fee))})` : ""} · {new Date(x.paid_at).toLocaleDateString("pt-BR")}</p><Button size="sm" variant="outline" aria-label={`Editar ${x.kind === "refund" ? "estorno" : "pagamento"} de ${brl(Number(x.amount))}`} onClick={() => { setEditing(x); setEdit({method:x.method, amount:String(x.amount), fee:String(x.fee), paid_at:x.paid_at.slice(0,10)}); }}><Pencil className="h-4 w-4" />Editar</Button></div>)}
      {editing && <section className="space-y-3 border-l-2 border-primary pl-3"><h4 className="font-semibold">Editar {editing.kind === "refund" ? "estorno" : "pagamento"}</h4><div className="grid grid-cols-2 gap-2"><Field l="Forma de pagamento"><Input value={edit.method} onChange={e=>setEdit({...edit,method:e.target.value})} /></Field><Field l="Valor recebido (R$)"><Input type="number" min="0.01" step="0.01" value={edit.amount} onChange={e=>setEdit({...edit,amount:e.target.value})} /></Field><Field l="Taxa (R$)"><Input type="number" min="0" step="0.01" value={edit.fee} onChange={e=>setEdit({...edit,fee:e.target.value})} /></Field><Field l="Data do pagamento"><Input type="date" value={edit.paid_at} onChange={e=>setEdit({...edit,paid_at:e.target.value})} /></Field></div><div className="flex flex-wrap gap-2"><Button disabled={saving} onClick={()=>void correct()}>Salvar correção</Button><Button variant="outline" disabled={saving} onClick={()=>setEditing(null)}>Cancelar edição</Button></div></section>}
      <div className="flex flex-wrap gap-1">
        <Sel value={p.kind} onChange={(e) => setP({ ...p, kind: e.target.value })}><option value="payment">Pagamento</option><option value="refund">Estorno/reembolso</option></Sel>
        <Input aria-label="Forma do recebimento" className="w-24" placeholder="Forma" value={p.method} onChange={(e) => setP({ ...p, method: e.target.value })} />
        <Input aria-label="Valor do recebimento" className="w-24" type="number" min="0.01" step="0.01" placeholder="R$" value={p.amount} onChange={(e) => setP({ ...p, amount: e.target.value })} />
        <Input aria-label="Taxa do recebimento" className="w-20" type="number" min="0" step="0.01" placeholder="Taxa" value={p.fee} onChange={(e) => setP({ ...p, fee: e.target.value })} />
        <Button size="sm" disabled={saving || !(+p.amount > 0) || +p.fee < 0 || !p.method.trim()} onClick={() => +p.amount > 0 && add("hosp_payments", { kind: p.kind, method: p.method.trim(), amount: +p.amount, fee: +p.fee || 0 }).then(ok => { if (ok) setP({ ...p, amount: "", fee: "" }); })}>Registrar</Button></div>
      <p className="text-sm font-semibold">{money(d).balance(r) > 0 ? `A receber: ${brl(money(d).balance(r))}` : money(d).balance(r) < 0 ? `Crédito do hóspede: ${brl(-money(d).balance(r))}` : "Conta quitada"}</p>
      {d.corrections.some(x => x.org_id === org && d.payHistory.some(p=>p.id===x.original_id&&p.reservation_id===r.id)) && <><Button size="sm" variant="ghost" onClick={()=>setHistory(!history)}>{history ? "Ocultar histórico" : "Histórico de correções"}</Button>{history && d.payHistory.filter(x=>x.reservation_id===r.id).map(x=><p key={x.id} className="text-xs text-muted-foreground">{d.corrections.some(c=>c.original_id===x.id) ? "Original corrigido" : d.corrections.some(c=>c.reversal_id===x.id) ? "Compensação da correção" : "Lançamento"} · {x.method} · {brl(Number(x.amount))} · {new Date(x.paid_at).toLocaleDateString("pt-BR")}</p>)}</>}
    </div>
  </div>;
}

function Calendario({ d, org, reload }: P) {
  const [editing, setEditing] = useState<Row | null>(null);
  const perms = useMyPerms(org);
  const canEdit = ["owner", "manager", "operator"].includes(d.role ?? "") && can(perms, "reservas", "edit");
  const [start, setStart] = useState(today()); const days = Array.from({ length: 14 }, (_, i) => addDays(start, i));
  const at = (room: string, day: string) => d.res.filter((r) => r.room_id === room && r.status !== "cancelled" && `${r.check_in}T${r.check_in_time}` < `${addDays(day,1)}T00:00:00` && `${r.check_out}T${r.check_out_time}` > `${day}T00:00:00`).sort((a,b)=>`${a.check_in}T${a.check_in_time}`.localeCompare(`${b.check_in}T${b.check_in_time}`));
  const guest = (id: string) => d.guests.find((g) => g.id === id)?.full_name ?? "Reservado";
  return <><Card className="space-y-2 overflow-x-auto p-3">
    <div className="flex items-center gap-2"><Button size="sm" variant="outline" onClick={() => setStart(addDays(start, -7))}>‹ Semana</Button><Input type="date" className="w-40" value={start} onChange={(e) => setStart(e.target.value)} /><Button size="sm" variant="outline" onClick={() => setStart(addDays(start, 7))}>Semana ›</Button></div>
    <table className="text-xs"><thead><tr><th className="p-1 text-left">Quarto</th>{days.map((x) => <th key={x} className="w-16 p-1">{x.slice(8)}/{x.slice(5, 7)}</th>)}</tr></thead>
      <tbody>{d.rooms.map((rm) => <tr key={rm.id}><td className="whitespace-nowrap p-1 font-medium">{rm.name}</td>{days.map((x) => { const reservations = at(rm.id, x); return <td key={x} className="min-w-28 p-0.5 align-top">{reservations.length ? reservations.map(r=><Button key={r.id} variant={r.status === "checked_in" ? "default" : "secondary"} disabled={!canEdit || !canEditReservation(d.role, r.status)} aria-label={`Editar reserva de ${guest(r.guest_id)} em ${x}`} title={guest(r.guest_id)} className="mb-1 h-auto w-full flex-col items-start gap-0 whitespace-normal rounded px-1 py-1 text-left text-xs" onClick={() => setEditing(r)}><span>{guest(r.guest_id).split(" ")[0]}</span><span>{r.check_in === x ? (r.check_in_time??"14:00").slice(0,5) : "00:00"}–{r.check_out === x ? (r.check_out_time??"12:00").slice(0,5) : "24:00"}</span></Button>) : <div className="h-7 rounded bg-muted" />}</td>; })}</tr>)}</tbody></table>
    <p className="text-xs text-muted-foreground">Verde escuro: hospedado agora · claro: reservado.</p>
  </Card>{editing && <ReservationEditor key={editing.id} reservation={editing} rooms={d.rooms} guestName={guest(editing.guest_id)} org={org} role={d.role} onClose={() => setEditing(null)} onSaved={reload} />}</>;
}

function Quartos({ d, org, reload }: P) {
  const blank = { name: "", number: "", category: "Quarto", beds: 1, max_guests: 2, amenities: "", base_rate: 0, notes: "" };
  const [editId, setEditId] = useState<string | null>(null);
  const [confirmAll, setConfirmAll] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [saving, setSaving] = useState(false);
  const [f, setF] = useState(blank); const [rate, setRate] = useState({ room_id: "", starts_on: today(), ends_on: addDays(today(), 30), rate: "" });
  const batch = async () => {
    let numbers: string[];
    try { numbers = roomNumbers(quantity, d.rooms.map((r) => r.number)); } catch (e) { toast.error(e instanceof Error ? e.message : "Quantidade inválida."); return; }
    setSaving(true);
    try {
      const { error } = await db.from("hosp_rooms").insert(numbers.map((number) => ({ org_id: org, number, name: `Quarto ${number}` })));
      if (error) { toast.error(errMsg(error)); return; }
      toast.success(`${numbers.length} quarto(s) cadastrado(s).`); reload();
    } finally { setSaving(false); }
  };
  const save = async (applyAll = false, decided = false) => {
    if (!f.name.trim()) { toast.error("Dê um nome ao quarto."); return; }
    if (editId && !decided) { setConfirmAll(true); return; }
    const values = { ...f, name: f.name.trim(), org_id: org, amenities: f.amenities.split(",").map((s) => s.trim()).filter(Boolean) };
    setSaving(true);
    try {
      const { error } = editId ? await db.from("hosp_rooms").update(values).eq("id", editId).eq("org_id", org) : await db.from("hosp_rooms").insert(values);
      if (error) { toast.error(errMsg(error)); return; }
      if (applyAll && editId) {
        const original = d.rooms.find(r=>r.id===editId);
        const changes = roomSharedChanges(original ?? {}, values);
        if (Object.keys(changes).length) {
          const result = await db.from("hosp_rooms").update(changes).eq("org_id",org).neq("id",editId);
          if (result.error) { toast.error("O quarto foi salvo, mas não foi possível aplicar aos demais."); reload(); return; }
        }
      }
      setConfirmAll(false); setF(blank); setEditId(null); toast.success(applyAll ? "Alterações aplicadas aos quartos." : "Quarto salvo."); reload();
    } finally { setSaving(false); }
  };
  const setStatus = async (id: string, status: string) => { const { error } = await db.from("hosp_rooms").update({ status }).eq("id", id); if (error) toast.error(errMsg(error)); else reload(); };
  const addRate = async () => { const { error } = await db.from("hosp_rates").insert({ ...rate, rate: +rate.rate, org_id: org }); if (error) toast.error(errMsg(error)); else { toast.success("Tarifa salva."); reload(); } };
  return <div className="space-y-4">
    <Dialog open={confirmAll} onOpenChange={open=>{if(!saving)setConfirmAll(open);}}><DialogContent><DialogHeader><DialogTitle>Aplicar aos demais quartos?</DialogTitle><DialogDescription>Os atributos que você alterou serão aplicados a todos os quartos. Nome, número e situação de cada quarto serão preservados.</DialogDescription></DialogHeader><div className="flex justify-end gap-3"><Button variant="outline" disabled={saving} onClick={()=>void save(false,true)}>Não, somente este</Button><Button disabled={saving} onClick={()=>void save(true,true)}>Sim, todos os quartos</Button></div></DialogContent></Dialog>
    <section className="flex flex-wrap items-end gap-3 border-b py-4"><h3 className="w-full font-semibold">Quartos da hospedagem · {d.rooms.length} cadastrado(s)</h3><Field l="Quantidade de novos quartos"><Input aria-label="Quantidade de novos quartos" type="number" min={1} step={1} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} /></Field><Button disabled={saving} onClick={() => void batch()}>Adicionar quartos</Button></section>
    <section className="space-y-3 border-b py-4"><h3 className="font-semibold">{editId ? "Editar acomodação" : "Nova acomodação"}</h3>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Field l="Nome"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Suíte Mar" /></Field>
        <Field l="Número"><Input value={f.number} onChange={(e) => setF({ ...f, number: e.target.value })} /></Field>
        <Field l="Categoria"><Sel value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{["Quarto", "Suíte", "Chalé", "Dormitório", "Apartamento"].map((x) => <option key={x}>{x}</option>)}</Sel></Field>
        <Field l="Diária padrão (R$)"><Input type="number" min={0} step="0.01" value={f.base_rate} onChange={(e) => setF({ ...f, base_rate: +e.target.value })} /></Field>
        <Field l="Camas"><Input type="number" min={0} value={f.beds} onChange={(e) => setF({ ...f, beds: +e.target.value })} /></Field>
        <Field l="Máx. hóspedes"><Input type="number" min={1} value={f.max_guests} onChange={(e) => setF({ ...f, max_guests: +e.target.value })} /></Field>
        <Field l="Comodidades (vírgula)"><Input value={f.amenities} onChange={(e) => setF({ ...f, amenities: e.target.value })} placeholder="Wi-Fi, ar, frigobar" /></Field>
        <Field l="Observações"><Input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
      </div><div className="flex gap-2"><Button disabled={saving} onClick={()=>void save()}>{editId ? "Salvar alterações" : "Cadastrar"}</Button>{editId && <Button variant="outline" onClick={() => { setEditId(null); setF(blank); }}>Cancelar edição</Button>}</div>
    </section>
    <Card className="space-y-2 p-4"><h3 className="font-semibold">Tarifa por período</h3>
      <div className="flex flex-wrap items-end gap-2">
        <Field l="Quarto"><Sel value={rate.room_id} onChange={(e) => setRate({ ...rate, room_id: e.target.value })}><option value="">Escolha</option>{d.rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Sel></Field>
        <Field l="De"><Input type="date" value={rate.starts_on} onChange={(e) => setRate({ ...rate, starts_on: e.target.value })} /></Field>
        <Field l="Até"><Input type="date" value={rate.ends_on} onChange={(e) => setRate({ ...rate, ends_on: e.target.value })} /></Field>
        <Field l="Diária (R$)"><Input type="number" step="0.01" value={rate.rate} onChange={(e) => setRate({ ...rate, rate: e.target.value })} /></Field>
        <Button onClick={() => rate.room_id && +rate.rate >= 0 && addRate()}>Salvar tarifa</Button></div>
    </Card>
    <div className="grid gap-2 sm:grid-cols-2">{d.rooms.map((r) => <Card key={r.id} className="space-y-1 p-3">
      <div className="flex flex-wrap justify-between gap-2"><p className="font-medium">{roomLabel(r)}</p><Sel aria-label={`Situação de ${r.name}`} value={r.status} onChange={(e) => setStatus(r.id, e.target.value)}>{Object.entries(ROOM_ST).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Sel></div>
      <Button variant="outline" size="sm" onClick={() => { setEditId(r.id); setF({ name: r.name, number: r.number, category: r.category, beds: r.beds, max_guests: r.max_guests, amenities: (r.amenities ?? []).join(", "), base_rate: Number(r.base_rate), notes: r.notes ?? "" }); }}>Editar quarto</Button>
      <p className="text-xs text-muted-foreground">{r.category} · {r.beds} cama(s) · até {r.max_guests} · {brl(Number(r.base_rate))}/noite</p>
      {r.amenities?.length > 0 && <p className="text-xs">{r.amenities.join(" · ")}</p>}
      {d.rates.filter((x) => x.room_id === r.id).map((x) => <p key={x.id} className="text-xs text-muted-foreground">{x.starts_on.split("-").reverse().join("/")}–{x.ends_on.split("-").reverse().join("/")}: {brl(Number(x.rate))}</p>)}
    </Card>)}</div>
  </div>;
}

function Hospedes({ d, org, reload }: P) {
  const blank = { full_name: "", document: "", phone: "", email: "", address: "", birth_date: "", preferences: "", notes: "" };
  const [f, setF] = useState(blank); const [s, setS] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const m = money(d);
  if (d.guestsHidden) return <p className="p-4 text-sm text-muted-foreground">Seu papel nesta empresa não permite ver dados de hóspedes.</p>;
  const save = async () => {
    if (saving) return;
    if (!f.full_name.trim()) { toast.error("Informe o nome."); return; }
    setSaving(true);
    try {
      const values = {...f,full_name:f.full_name.trim(),birth_date:f.birth_date||null,org_id:org};
      const result = editing ? await db.from("hosp_guests").update(values).eq("id",editing).eq("org_id",org).select("id").single() : await db.from("hosp_guests").insert(values);
      if (result.error) { toast.error(errMsg(result.error)); return; }
      setF(blank); setEditing(null); toast.success(editing ? "Cadastro atualizado." : "Hóspede cadastrado."); reload();
    } finally { setSaving(false); }
  };
  const norm = (x: string) => x.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const list = d.guests.filter((g) => !s || norm(`${g.full_name} ${g.document} ${g.phone} ${g.email}`).includes(norm(s)));
  return <div className="space-y-4">
    <Card className="space-y-3 p-4"><h3 id="guest-form" className="font-semibold">{editing ? "Editar hóspede" : "Novo hóspede"}</h3>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {([["full_name", "Nome completo"], ["document", "CPF ou documento"], ["phone", "Telefone"], ["email", "E-mail"], ["address", "Endereço"], ["preferences", "Preferências"], ["notes", "Observações"]] as const).map(([k, l]) => <Field key={k} l={l}><Input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>)}
        <Field l="Nascimento"><Input type="date" value={f.birth_date} onChange={(e) => setF({ ...f, birth_date: e.target.value })} /></Field>
      </div><div className="flex gap-2"><Button disabled={saving} onClick={save}>{editing ? "Salvar cadastro" : "Cadastrar"}</Button>{editing && <Button variant="outline" disabled={saving} onClick={()=>{setEditing(null);setF(blank);}}>Cancelar edição</Button>}</div>
    </Card>
    <Input placeholder="Buscar por nome, documento, telefone ou e-mail" value={s} onChange={(e) => setS(e.target.value)} />
    <div className="space-y-2">{list.map((g) => { const st = d.res.filter((r) => r.guest_id === g.id && r.status !== "cancelled"); return <Card key={g.id} className="p-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-medium">{g.full_name}</p><Button size="sm" variant="outline" onClick={()=>{setEditing(g.id);setF(Object.fromEntries(Object.keys(blank).map(k=>[k,g[k]??""])) as typeof blank);document.getElementById("guest-form")?.scrollIntoView({block:"center"});}}><Pencil className="h-4 w-4" />Editar hóspede</Button></div><p className="text-xs text-muted-foreground">{[g.document, g.phone, g.email].filter(Boolean).join(" · ")}</p>
      {g.preferences && <p className="text-xs">Preferências: {g.preferences}</p>}
      <p className="text-xs">{st.length} hospedagem(ns) · {brl(st.reduce((x, r) => x + m.total(r), 0))}</p>
    </Card>; })}</div>
  </div>;
}

function Limpeza({ d, org, reload }: P) {
  const [f, setF] = useState({ room_id: "", kind: "maintenance", assignee: "", description: "" });
  const room = (id: string) => d.rooms.find((r) => r.id === id)?.name ?? "";
  const add = async () => { if (!f.room_id) { toast.error("Escolha o quarto."); return; } const { error } = await db.from("hosp_tasks").insert({ ...f, org_id: org }); if (error) { toast.error(errMsg(error)); return; }
    await db.from("hosp_rooms").update({ status: f.kind === "cleaning" ? "cleaning" : "maintenance" }).eq("id", f.room_id); toast.success("Tarefa aberta."); reload(); };
  const start = async (id: string) => { await db.from("hosp_tasks").update({ status: "in_progress" }).eq("id", id); reload(); };
  const done = async (id: string) => { const { error } = await db.rpc("hosp_finish_task", { _task: id }); if (error) toast.error(errMsg(error)); else { toast.success("Concluída; quarto liberado."); reload(); } };
  const [kind, setKind] = useState("all");
  const tasks = [...d.tasks].filter((t) => kind === "all" || t.kind === kind).sort((a, b) => (b.opened_at as string).localeCompare(a.opened_at));
  return <div className="space-y-4">
    <Card className="flex flex-wrap items-end gap-2 p-4">
      <Field l="Quarto"><Sel aria-label="Quarto" value={f.room_id} onChange={(e) => setF({ ...f, room_id: e.target.value })}><option value="">Escolha</option>{d.rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Sel></Field>
      <Field l="Tipo"><Sel value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}><option value="cleaning">Limpeza</option><option value="maintenance">Manutenção</option></Sel></Field>
      <Field l="Responsável"><Input value={f.assignee} onChange={(e) => setF({ ...f, assignee: e.target.value })} /></Field>
      <Field l="Descrição"><Input value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
      <Button onClick={add}>Abrir tarefa</Button>
    </Card>
    <div className="flex flex-wrap gap-2">{([["all", "Todas"], ["maintenance", "Só manutenção"], ["cleaning", "Só limpeza"]] as const).map(([v, l]) => <Button key={v} size="sm" variant={kind === v ? "default" : "outline"} onClick={() => setKind(v)}>{l}</Button>)}</div>
    {(["open", "in_progress", "done"] as const).map((s) => <div key={s} className="space-y-2"><h3 className="font-semibold">{{ open: "A fazer", in_progress: "Em andamento", done: "Concluídas (histórico)" }[s]}</h3>
      {tasks.filter((t) => t.status === s).map((t) => <Card key={t.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
        <div><p>{t.kind === "cleaning" ? "Limpeza" : "Manutenção"} · {room(t.room_id)} {t.description && `— ${t.description}`}</p><p className="text-xs text-muted-foreground">{t.assignee || "Sem responsável"} · aberta {new Date(t.opened_at).toLocaleString("pt-BR")}{t.closed_at ? ` · concluída ${new Date(t.closed_at).toLocaleString("pt-BR")}` : ""}</p></div>
        {s === "open" && <Button size="sm" variant="outline" onClick={() => start(t.id)}>Iniciar</Button>}
        {s !== "done" && <Button size="sm" onClick={() => done(t.id)}>Concluir</Button>}
      </Card>)}</div>)}
  </div>;
}

function Financeiro({ d, org, reload }: P) {
  const qc = useQueryClient();
  const [detail, setDetail] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [receivedOnly, setReceivedOnly] = useState(false);
  const [a, setA] = useState(addDays(today(), -29)); const [b, setB] = useState(today());
  const [e, setE] = useState({ category: "Operacional", description: "", amount: "", spent_on: today(), expense_type: "unclassified", method: "" });
  const m = money(d);
  const pays = d.pays.filter((p) => inRange(p.paid_at, a, b));
  const recv = pays.filter((p) => p.kind === "payment").reduce((s, p) => s + Number(p.amount), 0);
  const refunds = pays.filter((p) => p.kind === "refund").reduce((s, p) => s + Number(p.amount), 0);
  const fees = pays.reduce((s, p) => s + Number(p.fee), 0);
  const exps = d.exps.filter((x) => inRange(x.spent_on, a, b)); const expT = exps.reduce((s, x) => s + Number(x.amount), 0);
  const resIn = d.res.filter((r) => r.status !== "cancelled" && inRange(r.check_in, a, b));
  const stay = resIn.reduce((s, r) => s + resTotal(r as never, 0), 0); const extra = resIn.reduce((s, r) => s + m.chargeBy(r.id), 0);
  const bills = pendingExpenses(d.entries, a, b);
  const pending = d.res.filter((r) => r.status !== "cancelled").reduce((s, r) => s + Math.max(0, m.balance(r)), 0);
  const add = async () => { if (!(+e.amount > 0)) return; const { error } = await db.from("hosp_expenses").insert({ ...e, amount: +e.amount, org_id: org }); if (error) { toast.error(errMsg(error)); return; } toast.success("Despesa lançada."); setE({ ...e, description: "", amount: "" }); reload(); };
  return <div className="space-y-4">
    <Dialog open={detail!==null} onOpenChange={open=>{if(!open){setDetail(null);setSelected(null);}}}><DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl"><DialogHeader><DialogTitle>{detail}</DialogTitle><DialogDescription>{detail === "A receber · todas as reservas" ? "Saldos em aberto de todas as reservas." : `${a.split("-").reverse().join("/")} a ${b.split("-").reverse().join("/")}`}</DialogDescription></DialogHeader>
      {selected ? <><Button variant="outline" onClick={()=>setSelected(null)}>Voltar aos lançamentos</Button>{d.res.filter(r=>r.id===selected).map(r=><div key={r.id}><h3 className="font-semibold">{d.guests.find(g=>g.id===r.guest_id)?.full_name??"Hóspede"} · {d.rooms.find(q=>q.id===r.room_id)?.name}</h3><p className="text-sm">Total {brl(m.total(r))} · A receber {brl(Math.max(0,m.balance(r)))}</p><Conta r={r} d={d} org={org} reload={reload} /></div>)}</> : <>
      {["Receita de hospedagem (reservas)","Receitas adicionais","A receber · todas as reservas"].includes(detail??"") && <><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={receivedOnly} onChange={e=>setReceivedOnly(e.target.checked)} />Somente saldo pendente</label>{(detail==="A receber · todas as reservas" ? d.res.filter(r=>r.status!=="cancelled") : resIn).filter(r=>(!receivedOnly&&detail!=="A receber · todas as reservas")||m.balance(r)>0).map(r=><div key={r.id} className="space-y-2 border-b border-border py-3"><div className="flex flex-wrap justify-between gap-2"><div><p className="font-medium">{d.guests.find(g=>g.id===r.guest_id)?.full_name??"Hóspede"} · {d.rooms.find(q=>q.id===r.room_id)?.name}</p><p className="text-sm text-muted-foreground">{r.check_in.split("-").reverse().join("/")} · {m.balance(r)>0 ? `A receber ${brl(m.balance(r))}` : m.balance(r)<0 ? `Crédito ${brl(-m.balance(r))}` : "Quitada"}</p></div><strong>{brl(detail==="Receitas adicionais"?m.chargeBy(r.id):detail==="A receber · todas as reservas"?m.balance(r):resTotal(r as never,0))}</strong></div>{detail==="Receitas adicionais"&&d.charges.filter(c=>c.reservation_id===r.id).map(c=><p key={c.id} className="text-sm">{c.category} · {c.description} · {brl(Number(c.amount))}</p>)}<Button size="sm" onClick={()=>setSelected(r.id)}><Wallet className="h-4 w-4" />{m.balance(r)>0?"Registrar recebimento":"Conta do hóspede"}</Button></div>)}</>}
      {["Pagamentos recebidos","Estornos e reembolsos","Taxas de pagamento","Resultado (caixa)"].includes(detail??"") && pays.filter(p=>detail==="Pagamentos recebidos"?p.kind==="payment":detail==="Estornos e reembolsos"?p.kind==="refund":detail==="Taxas de pagamento"?Number(p.fee)>0:true).map(p=><div key={p.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-3"><div><p className="font-medium">{d.guests.find(g=>g.id===d.res.find(r=>r.id===p.reservation_id)?.guest_id)?.full_name??"Hóspede"}</p><p className="text-sm text-muted-foreground">{p.kind==="refund"?"Estorno":"Recebido"} · {p.method} · {new Date(p.paid_at).toLocaleDateString("pt-BR")} · {brl(Number(p.amount))}{Number(p.fee)>0?` · Taxa ${brl(Number(p.fee))}`:""}</p></div><Button variant="outline" size="sm" onClick={()=>setSelected(p.reservation_id)}>Ver pagamento</Button></div>)}
      {["Despesas operacionais","Resultado (caixa)"].includes(detail??"") && exps.map(e=><div key={e.id} className="flex flex-wrap justify-between gap-2 border-b border-border py-3 text-sm"><span>{e.category} · {e.description} · {e.spent_on.split("-").reverse().join("/")}</span><strong>{brl(Number(e.amount))}</strong></div>)}
      <p className="text-sm text-muted-foreground">{detail==="Resultado (caixa)"?`Recebimentos − estornos − taxas − despesas = ${brl(recv-refunds-fees-expT)}`:detail==="Despesas operacionais"&&exps.length===0?"Nenhuma despesa no período.":""}</p></>}
    </DialogContent></Dialog>
    <Period a={a} b={b} set={(x, y) => { setA(x); setB(y); }} />
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <Stat onClick={()=>{setDetail("Receita de hospedagem (reservas)");setSelected(null);setReceivedOnly(false);}} l="Receita de hospedagem (reservas)" v={brl(stay)} /><Stat onClick={()=>{setDetail("Receitas adicionais");setSelected(null);setReceivedOnly(false);}} l="Receitas adicionais" v={brl(extra)} />
      <Stat onClick={()=>{setDetail("Pagamentos recebidos");setSelected(null);setReceivedOnly(false);}} l="Pagamentos recebidos" v={brl(recv)} /><Stat onClick={()=>{setDetail("Estornos e reembolsos");setSelected(null);setReceivedOnly(false);}} l="Estornos e reembolsos" v={brl(refunds)} />
      <Stat onClick={()=>{setDetail("Taxas de pagamento");setSelected(null);setReceivedOnly(false);}} l="Taxas de pagamento" v={brl(fees)} /><Stat onClick={()=>{setDetail("Despesas operacionais");setSelected(null);setReceivedOnly(false);}} l="Despesas operacionais" v={brl(expT)} />
      <Stat onClick={()=>{setDetail("A receber · todas as reservas");setSelected(null);setReceivedOnly(false);}} l="A receber · todas as reservas" v={brl(pending)} /><Stat onClick={()=>{setDetail("Resultado (caixa)");setSelected(null);setReceivedOnly(false);}} l="Resultado (caixa)" v={brl(recv - refunds - fees - expT)} />
    </div>
    <section className="space-y-3 border-y border-border py-4"><h3 className="font-semibold">Contas a pagar · {brl(bills.reduce((s,e)=>s+Number(e.amount),0))}</h3>{bills.map(bill=><div key={bill.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3"><div><p className="font-medium">{bill.description}</p><p className="text-sm text-muted-foreground">Pendente · Vencimento {bill.due_on.split("-").reverse().join("/")}</p></div><strong className="text-destructive">−{brl(Number(bill.amount))}</strong><Button onClick={async()=>{const method=prompt("Forma de pagamento:","Pix");if(method===null)return;const {error}=await db.rpc("biz_entry_status",{_id:bill.id,_status:"settled",_method:method});if(error){toast.error(errMsg(error));return;}toast.success("Pagamento confirmado.");await qc.invalidateQueries({queryKey:["business",org]});reload();}}>Confirmar pagamento</Button></div>)}{!bills.length&&<p className="text-sm text-muted-foreground">Nenhuma conta a pagar no período.</p>}</section>
    <p className="text-xs text-muted-foreground">O caixa conta só o dinheiro recebido; a receita por reserva mostra o que foi vendido. Um não soma no outro, então não há duplicidade.</p>
    <section className="space-y-2 border-y border-border py-4"><h3 className="font-semibold">Reservas com saldo a receber</h3>{d.res.filter(r=>r.status!=="cancelled"&&m.balance(r)>0).map(r=><div key={r.id} className="flex flex-wrap justify-between gap-2 text-sm"><span>{d.guests.find(g=>g.id===r.guest_id)?.full_name??"Hóspede"} · {d.rooms.find(q=>q.id===r.room_id)?.name} · {r.check_in.split("-").reverse().join("/")}</span><strong>{brl(m.balance(r))}</strong></div>)}{pending===0&&<p className="text-sm text-muted-foreground">Nenhuma reserva com saldo pendente.</p>}</section>
    <Card className="flex flex-wrap items-end gap-2 p-4"><h3 className="w-full font-semibold">Nova despesa</h3>
      <CategoryField org={org} kind="payable" value={e.category} onChange={category => setE({ ...e, category })} /><ExpenseType value={e.expense_type} onChange={expense_type => setE({ ...e, expense_type })} /><PaymentMethod value={e.method} onChange={method => setE({ ...e, method })} />
      <Field l="Descrição"><Input value={e.description} onChange={(x) => setE({ ...e, description: x.target.value })} /></Field>
      <Field l="Valor"><Input type="number" step="0.01" value={e.amount} onChange={(x) => setE({ ...e, amount: x.target.value })} /></Field>
      <Field l="Data"><Input type="date" value={e.spent_on} onChange={(x) => setE({ ...e, spent_on: x.target.value })} /></Field>
      <Button onClick={add}>Lançar</Button></Card>
    <Card className="p-4"><h3 className="mb-2 font-semibold">Fluxo de caixa</h3>
      {[...pays.map((p) => ({ dt: p.paid_at.slice(0, 10), l: p.kind === "refund" ? `Estorno · ${p.method}` : `Recebimento · ${p.method}`, v: (p.kind === "refund" ? -1 : 1) * Number(p.amount) - Number(p.fee) })), ...exps.map((x) => ({ dt: x.spent_on, l: `${x.category} · ${x.description}`, v: -Number(x.amount) }))]
        .sort((x, y) => y.dt.localeCompare(x.dt)).map((x, i) => <p key={i} className="flex justify-between text-xs"><span>{x.dt.split("-").reverse().join("/")} — {x.l}</span><span className={x.v < 0 ? "text-destructive" : ""}>{brl(x.v)}</span></p>)}
    </Card>
  </div>;
}

function Relatorios({ d }: P) {
  const [a, setA] = useState(today().slice(0, 7) + "-01"); const [b, setB] = useState(today());
  const m = money(d);
  const rs = d.res.filter((r) => inRange(r.check_in, a, b)); const ok = rs.filter((r) => r.status !== "cancelled");
  const byRoom = useMemo(() => d.rooms.map((rm) => { const x = ok.filter((r) => r.room_id === rm.id); return { rm, rev: x.reduce((s, r) => s + m.total(r), 0), n: x.reduce((s, r) => s + nights(r.check_in, r.check_out), 0), occ: occupancy(d.res.filter((r) => r.room_id === rm.id) as never, 1, a, addDays(b, 1)) }; }), [d, a, b]); // eslint-disable-line react-hooks/exhaustive-deps
  const byMonth: Record<string, number> = {}; ok.forEach((r) => { const k = r.check_in.slice(0, 7); byMonth[k] = (byMonth[k] ?? 0) + m.total(r); });
  const counts: Record<string, number> = {}; d.res.filter((r) => r.status !== "cancelled").forEach((r) => (counts[r.guest_id] = (counts[r.guest_id] ?? 0) + 1));
  const recurring = d.guests.filter((g) => (counts[g.id] ?? 0) > 1);
  const expBy: Record<string, number> = {}; d.exps.filter((x) => inRange(x.spent_on, a, b)).forEach((x) => (expBy[x.category] = (expBy[x.category] ?? 0) + Number(x.amount)));
  const cash = d.pays.filter((p) => inRange(p.paid_at, a, b)).reduce((s, p) => s + (p.kind === "refund" ? -1 : 1) * Number(p.amount) - Number(p.fee), 0);
  const expT = Object.values(expBy).reduce((s, v) => s + v, 0);
  const k = lodgingKpis(d.res as never, d.rooms.length, a, addDays(b, 1));
  const split = expenseSplit(d.exps.filter((x) => inRange(x.spent_on, a, b)) as never);
  const mt = maintenanceStats(d.tasks as never, a, addDays(b, 1));
  const exportRows = [["Indicador", "Valor"], ["Período", `${a} a ${b}`], ["Diárias vendidas", k.nightsSold], ["Diária média", k.adr.toFixed(2)], ["Receita por quarto disponível", k.revpar.toFixed(2)], ["Despesas fixas", split.fixed.toFixed(2)], ["Despesas variáveis", split.variable.toFixed(2)], ["Manutenções abertas", mt.open + mt.inProgress], ["Manutenções concluídas", mt.done], ["Reservas", rs.length], ["Cancelamentos", rs.length-ok.length], ["Recebimentos líquidos", cash.toFixed(2)], ["Despesas", expT.toFixed(2)], ["Resultado", (cash-expT).toFixed(2)], ...byRoom.map(({rm,rev,n,occ}) => [rm.name, `Receita ${rev.toFixed(2)}; diárias ${n}; ocupação ${(occ*100).toFixed(2)}%`])];
  return <div className="space-y-4">
    <Period a={a} b={b} set={(x, y) => { setA(x); setB(y); }} />
    <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => downloadText(csv(exportRows), "contiva-hospedagem.csv")}>Exportar relatório</Button></div>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <Stat l="A receber · reservas do período" v={brl(ok.reduce((s,r)=>s+Math.max(0,m.balance(r)),0))} /><Stat l="Reservas" v={rs.length} /><Stat l="Cancelamentos" v={`${rs.length - ok.length} (${rs.length ? Math.round(((rs.length - ok.length) / rs.length) * 100) : 0}%)`} />
      <Stat l="Ocupação" v={`${Math.round(occupancy(d.res as never, d.rooms.length, a, addDays(b, 1)) * 100)}%`} /><Stat l="Resultado financeiro" v={brl(cash - expT)} />
    </div>
    <section className="space-y-2"><h3 className="font-semibold">Indicadores da pousada</h3><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <Stat l="Ocupação no período" v={`${Math.round(k.occupancy * 100)}%`} /><Stat l="Diária média" v={brl(k.adr)} /><Stat l="Receita por quarto disponível" v={brl(k.revpar)} /><Stat l="Diárias vendidas" v={`${k.nightsSold} de ${k.available}`} />
    </div><p className="text-xs text-muted-foreground">Diária média = valor das diárias ÷ diárias vendidas. Receita por quarto disponível = valor das diárias ÷ (quartos × dias do período). Extras e consumo não entram nesses dois.</p></section>
    <section className="space-y-2"><h3 className="font-semibold">Despesas da pousada</h3><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <Stat l="Total no período" v={brl(split.total)} /><Stat l="Fixas" v={brl(split.fixed)} /><Stat l="Variáveis" v={brl(split.variable)} /><Stat l="Não classificadas" v={brl(split.unclassified)} />
    </div></section>
    <section className="space-y-2"><h3 className="font-semibold">Manutenção</h3><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <Stat l="A fazer" v={mt.open} /><Stat l="Em andamento" v={mt.inProgress} /><Stat l="Concluídas no período" v={mt.done} /><Stat l="Tempo médio para resolver" v={mt.avgHours === null ? "—" : `${mt.avgHours.toLocaleString("pt-BR")} h`} />
    </div>{Object.keys(mt.byRoom).length > 0 && <Card className="p-4"><h4 className="mb-2 text-sm font-semibold">Chamados por quarto no período</h4>{Object.entries(mt.byRoom).sort((x, y) => y[1] - x[1]).map(([id, n]) => <p key={id} className="flex justify-between text-xs"><span>{d.rooms.find((q) => q.id === id)?.name ?? "Quarto"}</span><span>{n} chamado(s)</span></p>)}</Card>}</section>
    <Card className="p-4"><h3 className="mb-2 font-semibold">Receita por quarto e desempenho</h3>
      {byRoom.map(({ rm, rev, n, occ }) => <p key={rm.id} className="flex justify-between text-xs"><span>{rm.name}</span><span>{n} diária(s) · ocupação {Math.round(occ * 100)}% · {brl(rev)}</span></p>)}</Card>
    <Card className="p-4"><h3 className="mb-2 font-semibold">Receita por mês</h3><Bars items={Object.entries(byMonth).sort()} /></Card>
    <Card className="p-4"><h3 className="mb-2 font-semibold">Despesas por categoria</h3><Bars items={Object.entries(expBy)} /></Card>
    <Card className="p-4"><h3 className="mb-2 font-semibold">Hóspedes recorrentes</h3>{d.guestsHidden ? <p className="text-xs text-muted-foreground">Sem permissão.</p> : recurring.length ? recurring.map((g) => <p key={g.id} className="text-xs">{g.full_name} · {counts[g.id]} hospedagens</p>) : <p className="text-xs text-muted-foreground">Nenhum ainda.</p>}</Card>
  </div>;
}
