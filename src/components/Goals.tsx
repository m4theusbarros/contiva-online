import { Suspense, useState } from "react";
import { queryOptions, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Archive, Check, Pencil, Plus, Target } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cashflowOptions } from "./BusinessCashflow";
import { brDate, pct, salesEvents, Fact } from "./BusinessTrends";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { periodTotals, monthEnd, type TrendEvent } from "@/lib/business-trends";
import { GOAL_METRICS, GOAL_STATUS, SERVICE_METRICS, goalProgress, type GoalMetric, type GoalStatus } from "@/lib/goals";
import { brl } from "@/lib/hosp";
import type { CashMovement } from "@/lib/business-cashflow";
import type { Database } from "@/integrations/supabase/types";

export type Goal = Database["public"]["Tables"]["biz_goals"]["Row"];
/** Service-specific indicators (occupancy, average rate…) measured for [from, to]; null when this service does not have the metric. */
export type GoalExtra = (metric: GoalMetric, from: string, to: string) => number | null;
type Service = "restaurant" | "hospitality";
export const goalsOptions = (org: string) => queryOptions({ queryKey: ["biz-goals", org], queryFn: async () => {
  const r = await supabase.from("biz_goals").select("*").eq("org_id", org).order("starts_on", { ascending: false });
  if (r.error) throw r.error; return r.data;
} });

export const formatGoal = (metric: GoalMetric, n: number) => { const unit = GOAL_METRICS[metric].unit; return unit === "money" ? brl(n) : unit === "percent" ? pct(n) : n.toLocaleString("pt-BR", { maximumFractionDigits: 0 }); };
export function goalActual(goal: Pick<Goal, "metric" | "starts_on" | "ends_on">, movements: CashMovement[], events: TrendEvent[], today: string, extra?: GoalExtra) {
  const metric = goal.metric as GoalMetric, to = today < goal.ends_on ? today : goal.ends_on;
  if (today < goal.starts_on) return 0;
  const own = extra?.(metric, goal.starts_on, to);
  if (own !== null && own !== undefined) return own;
  const t = periodTotals(movements, events, goal.starts_on, to);
  return metric === "revenue" ? t.revenue : metric === "profit" ? t.result : metric === "expenses" ? t.expenses : metric === "orders" ? t.count : metric === "ticket" ? t.ticket : 0;
}
const TONE: Record<GoalStatus, string> = { reached: "bg-primary/15 text-primary", running: "bg-muted text-foreground", missed: "bg-destructive/15 text-destructive", scheduled: "bg-muted text-muted-foreground" };
const metricLabel = (metric: string, service: Service) => metric === "orders" && service === "restaurant" ? "Quantidade de pedidos" : GOAL_METRICS[metric as GoalMetric]?.label ?? metric;

function useGoalRows(org: string, service: Service, events: TrendEvent[] | undefined, extra: GoalExtra | undefined) {
  const { data: movements } = useSuspenseQuery(cashflowOptions(org, service));
  const { data: goals } = useSuspenseQuery(goalsOptions(org));
  const today = new Date().toLocaleDateString("en-CA"), ev = events ?? salesEvents(movements);
  return { today, rows: goals.filter(g => g.active).map(goal => { const actual = goalActual(goal, movements, ev, today, extra); return { goal, actual, progress: goalProgress({ metric: goal.metric as GoalMetric, target: Number(goal.target), starts_on: goal.starts_on, ends_on: goal.ends_on }, actual, today) }; }) };
}
type Row = ReturnType<typeof useGoalRows>["rows"][number];

function Bar({ row }: { row: Row }) {
  const lower = GOAL_METRICS[row.goal.metric as GoalMetric].lowerIsBetter, width = Math.max(0, Math.min(100, row.progress.percent));
  return <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(width)} aria-label={`Progresso da meta ${row.goal.name}`}><div className={`h-full rounded-full ${row.progress.status === "missed" || (lower && row.progress.percent > 100) ? "bg-destructive" : "bg-primary"}`} style={{ width: `${width}%` }} /></div>;
}
const Badge = ({ status }: { status: GoalStatus }) => <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[status]}`}>{GOAL_STATUS[status]}</span>;

type Props = { org: string; service: Service; canManage: boolean; events?: TrendEvent[]; extra?: GoalExtra };
function GoalsInner({ org, service, canManage, events, extra }: Props) {
  const qc = useQueryClient();
  const { rows, today } = useGoalRows(org, service, events, extra);
  const cur = today.slice(0, 7);
  const blank = { name: "", metric: SERVICE_METRICS[service][0] as GoalMetric, target: "", period: "monthly" as "monthly" | "yearly", starts_on: `${cur}-01`, ends_on: monthEnd(cur) };
  const [form, setForm] = useState(blank), [id, setId] = useState<string | null>(null), [open, setOpen] = useState(false), [busy, setBusy] = useState(false);
  const setPeriod = (period: "monthly" | "yearly", start = form.starts_on) => {
    const s = /^\d{4}-\d{2}-\d{2}$/.test(start) ? start : today;
    setForm(f => ({ ...f, period, starts_on: s, ends_on: period === "monthly" ? (s.endsWith("-01") ? monthEnd(s.slice(0, 7)) : shiftDay(s, 1, "month")) : (s.endsWith("-01-01") ? `${s.slice(0, 4)}-12-31` : shiftDay(s, 1, "year")) }));
  };
  const save = async () => {
    const target = Number(form.target.replace(",", "."));
    if (!form.name.trim() || !(target > 0) || form.ends_on < form.starts_on) { toast.error("Informe nome, valor maior que zero e datas válidas."); return; }
    if (form.metric === "occupancy" && target > 100) { toast.error("A taxa de ocupação vai até 100%."); return; }
    setBusy(true);
    const row = { name: form.name.trim(), metric: form.metric, target, period: form.period, starts_on: form.starts_on, ends_on: form.ends_on };
    const r = id ? await supabase.from("biz_goals").update(row).eq("id", id).eq("org_id", org) : await supabase.from("biz_goals").insert({ ...row, org_id: org });
    setBusy(false);
    if (r.error) { toast.error(r.error.code === "42501" ? "Seu papel não permite cadastrar metas." : "Não foi possível salvar a meta."); return; }
    toast.success("Meta salva."); setForm(blank); setId(null); setOpen(false); await qc.invalidateQueries({ queryKey: ["biz-goals", org] });
  };
  const archive = async (g: Goal) => {
    if (!window.confirm(`Arquivar a meta "${g.name}"? Ela sai do acompanhamento, mas continua registrada.`)) return;
    const r = await supabase.from("biz_goals").update({ active: false }).eq("id", g.id).eq("org_id", org);
    if (r.error) { toast.error("Não foi possível arquivar."); return; }
    toast.success("Meta arquivada."); await qc.invalidateQueries({ queryKey: ["biz-goals", org] });
  };
  const current = rows.filter(r => today <= r.goal.ends_on), past = rows.filter(r => today > r.goal.ends_on);
  const count = (s: GoalStatus) => rows.filter(r => r.progress.status === s).length;
  return <section className="min-w-0 space-y-6 py-3">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Metas</h2><p className="text-sm text-muted-foreground">Acompanhamento automático com os resultados reais registrados.</p></div>{canManage && <Button onClick={() => { setOpen(!open); setId(null); setForm(blank); }}><Plus className="h-4 w-4" />Nova meta</Button>}</header>
    {open && canManage && <form className="biz-filters" onSubmit={e => { e.preventDefault(); void save(); }}>
      <label className="grid gap-1 text-sm">Nome da meta<Input required maxLength={120} placeholder="Ex.: Faturar mais em dezembro" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
      <label className="grid gap-1 text-sm">Indicador<select aria-label="Indicador da meta" className="h-10 rounded-md border border-input bg-background px-3 text-sm" value={form.metric} onChange={e => setForm({ ...form, metric: e.target.value as GoalMetric })}>{SERVICE_METRICS[service].map(m => <option key={m} value={m}>{metricLabel(m, service)}</option>)}</select></label>
      <label className="grid gap-1 text-sm">{GOAL_METRICS[form.metric].unit === "money" ? "Valor desejado (R$)" : GOAL_METRICS[form.metric].unit === "percent" ? "Valor desejado (%)" : "Quantidade desejada"}<Input required inputMode="decimal" type="number" min="0.01" step="0.01" value={form.target} onChange={e => setForm({ ...form, target: e.target.value })} /></label>
      <label className="grid gap-1 text-sm">Período<select aria-label="Período da meta" className="h-10 rounded-md border border-input bg-background px-3 text-sm" value={form.period} onChange={e => setPeriod(e.target.value as "monthly" | "yearly", e.target.value === "yearly" ? `${form.starts_on.slice(0, 4)}-01-01` : `${form.starts_on.slice(0, 7)}-01`)}><option value="monthly">Mensal</option><option value="yearly">Anual</option></select></label>
      <label className="grid gap-1 text-sm">Início<Input required type="date" value={form.starts_on} onChange={e => setPeriod(form.period, e.target.value)} /></label>
      <label className="grid gap-1 text-sm">Término<Input required type="date" min={form.starts_on} value={form.ends_on} onChange={e => setForm({ ...form, ends_on: e.target.value })} /></label>
      <Button disabled={busy} type="submit"><Check className="h-4 w-4" />{id ? "Salvar alterações" : "Salvar meta"}</Button><Button type="button" variant="outline" onClick={() => { setOpen(false); setId(null); }}>Cancelar</Button>
      {GOAL_METRICS[form.metric].lowerIsBetter && <p className="col-span-full w-full text-xs text-muted-foreground">Para reduzir despesas, informe o teto que não quer ultrapassar no período.</p>}
    </form>}
    <div className="grid grid-cols-3 gap-3"><Fact label="Atingidas" value={count("reached")} /><Fact label="Em andamento" value={count("running") + count("scheduled")} /><Fact label="Não atingidas" value={count("missed")} /></div>
    {!rows.length && <p className="rounded-lg border border-dashed border-border p-6 text-sm text-muted-foreground">Nenhuma meta cadastrada ainda.{canManage ? " Use “Nova meta” para começar." : ""}</p>}
    {current.length > 0 && <div className="grid gap-4 lg:grid-cols-2">{current.map(row => { const { goal: g, progress: p, actual } = row, metric = g.metric as GoalMetric, meta = GOAL_METRICS[metric]; return <article key={g.id} className="min-w-0 space-y-4 rounded-2xl border border-border bg-card p-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3"><div className="min-w-0"><h3 className="break-words font-semibold">{g.name}</h3><p className="text-xs text-muted-foreground">{metricLabel(metric, service)} · {g.period === "yearly" ? "Anual" : "Mensal"} · {brDate(g.starts_on)} a {brDate(g.ends_on)}</p></div><Badge status={p.status} /></div>
      <div className="space-y-2"><div className="flex flex-wrap items-baseline justify-between gap-2"><strong className="text-2xl">{formatGoal(metric, actual)}</strong><span className="text-sm text-muted-foreground">{meta.lowerIsBetter ? "teto" : "meta"} {formatGoal(metric, Number(g.target))}</span></div><Bar row={row} /><p className="text-sm font-medium">{pct(p.percent)} {meta.lowerIsBetter ? "do teto utilizado" : "alcançado"}</p></div>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <Fact label={meta.lowerIsBetter ? (p.remaining >= 0 ? "Ainda disponível" : "Acima do teto") : "Falta"} value={formatGoal(metric, Math.abs(p.remaining))} tone={meta.lowerIsBetter && p.remaining < 0 ? "text-destructive" : ""} />
        <Fact label={meta.cumulative ? "Projeção até o fim" : "Resultado até agora"} value={p.projection === null ? "—" : formatGoal(metric, p.projection)} tone={p.projectedToReach === false ? "text-destructive" : ""} />
        <Fact label="Dias restantes" value={p.remainingDays} />
        {p.perDay !== null && <Fact label="Necessário por dia" value={formatGoal(metric, p.perDay)} />}
      </dl>
      {p.status === "running" && p.projectedToReach !== null && meta.cumulative && <p className="text-xs text-muted-foreground">{p.projectedToReach ? (meta.lowerIsBetter ? "No ritmo atual, as despesas ficam dentro do teto." : "No ritmo atual, a meta será atingida.") : (meta.lowerIsBetter ? "No ritmo atual, as despesas passam do teto." : "No ritmo atual, a meta não será atingida.")}</p>}
      {canManage && <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => { setId(g.id); setOpen(true); setForm({ name: g.name, metric, target: String(g.target), period: g.period === "yearly" ? "yearly" : "monthly", starts_on: g.starts_on, ends_on: g.ends_on }); window.scrollTo({ top: 0 }); }}><Pencil className="h-4 w-4" />Editar</Button><Button size="sm" variant="ghost" onClick={() => void archive(g)}><Archive className="h-4 w-4" />Arquivar</Button></div>}
    </article>; })}</div>}
    {past.length > 0 && <section className="biz-panel space-y-3"><h3 className="text-lg font-semibold">Histórico de metas</h3><div className="biz-table"><table className="w-full text-sm"><thead><tr className="text-left"><th className="p-3">Meta</th><th className="p-3">Período</th><th className="p-3 text-right">Meta</th><th className="p-3 text-right">Resultado</th><th className="p-3 text-right">Alcançado</th><th className="p-3">Situação</th></tr></thead><tbody>{past.map(({ goal: g, actual, progress: p }) => <tr key={g.id} className="border-t border-border"><th className="p-3 text-left font-medium">{g.name}<span className="block text-xs font-normal text-muted-foreground">{metricLabel(g.metric, service)}</span></th><td className="whitespace-nowrap p-3">{brDate(g.starts_on)} a {brDate(g.ends_on)}</td><td className="whitespace-nowrap p-3 text-right">{formatGoal(g.metric as GoalMetric, Number(g.target))}</td><td className="whitespace-nowrap p-3 text-right font-semibold">{formatGoal(g.metric as GoalMetric, actual)}</td><td className="p-3 text-right">{pct(p.percent)}</td><td className="p-3"><Badge status={p.status} /></td></tr>)}</tbody></table></div></section>}
  </section>;
}
function shiftDay(date: string, n: number, unit: "month" | "year") {
  const d = new Date(`${date}T12:00:00Z`);
  if (unit === "month") d.setUTCMonth(d.getUTCMonth() + n); else d.setUTCFullYear(d.getUTCFullYear() + n);
  d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10);
}
export function Goals(props: Props) {
  return <Suspense fallback={<p className="py-6 text-muted-foreground">Carregando metas…</p>}><GoalsInner {...props} /></Suspense>;
}

/** Compact strip for the dashboards: the goals running today. */
function SummaryInner({ org, service, events, extra, onOpen }: Omit<Props, "canManage"> & { onOpen: () => void }) {
  const { rows, today } = useGoalRows(org, service, events, extra);
  const running = rows.filter(r => today >= r.goal.starts_on && today <= r.goal.ends_on).slice(0, 4);
  if (!running.length) return null;
  return <section className="space-y-3 border-b border-border py-5"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-lg font-bold"><Target className="h-5 w-5 text-primary" />Metas em andamento</h2><Button size="sm" variant="outline" onClick={onOpen}>Ver metas</Button></div>
    <div className="grid gap-3 sm:grid-cols-2">{running.map(row => <div key={row.goal.id} className="min-w-0 space-y-2 rounded-xl border border-border p-4"><div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"><p className="truncate text-sm font-medium">{row.goal.name}</p><span className="text-sm font-semibold">{pct(row.progress.percent, 0)}</span></div><Bar row={row} /><p className="text-xs text-muted-foreground">{formatGoal(row.goal.metric as GoalMetric, row.actual)} de {formatGoal(row.goal.metric as GoalMetric, Number(row.goal.target))}{row.progress.perDay !== null ? ` · ${formatGoal(row.goal.metric as GoalMetric, row.progress.perDay)} por dia até o fim` : ""}</p></div>)}</div></section>;
}
export function GoalsSummary(props: Omit<Props, "canManage"> & { onOpen: () => void }) {
  const probe = useQuery({ ...goalsOptions(props.org), retry: false });
  if (!probe.data?.some(g => g.active)) return null;
  return <Suspense fallback={null}><SummaryInner {...props} /></Suspense>;
}
