import { Suspense, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileText, Target } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cashflowOptions } from "./BusinessCashflow";
import { salesEvents } from "./BusinessTrends";
import { goalActual, goalsOptions, type GoalExtra } from "./Goals";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import type { TrendEvent } from "@/lib/business-trends";
import { goalProgress, type GoalMetric } from "@/lib/goals";
import { COMMON_SECTIONS, commonSections, dateBr, goalsReport, type GoalRow } from "@/lib/report-content";
import type { ReportSection } from "@/lib/report-pdf";

export type ExtraSection = { key: string; label: string };
type Props = { org: string; service: "restaurant" | "hospitality"; name: string; countLabel: string; events?: TrendEvent[]; goalExtra?: GoalExtra; extraOptions: ExtraSection[]; buildExtra: (key: string, from: string, to: string, today: string) => ReportSection[]; loading?: boolean };
const lastDay = (m: string) => { const d = new Date(`${m}-01T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() + 1, 0); return d.toISOString().slice(0, 10); };
const shift = (m: string, n: number) => { const d = new Date(`${m}-01T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
const slug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "empresa";

function Builder({ org, service, name, countLabel, events: given, goalExtra, extraOptions, buildExtra, loading }: Props) {
  const { data: movements } = useSuspenseQuery(cashflowOptions(org, service));
  const { data: goals } = useSuspenseQuery(goalsOptions(org));
  const today = new Date().toLocaleDateString("en-CA"), cur = today.slice(0, 7);
  const options = [...COMMON_SECTIONS, ...extraOptions];
  const [from, setFrom] = useState(`${cur}-01`), [to, setTo] = useState(today), [picked, setPicked] = useState(() => new Set(options.map(o => o.key))), [busy, setBusy] = useState(false);
  const valid = !!from && !!to && from <= to;
  const events = given ?? salesEvents(movements);
  const serviceName = service === "restaurant" ? "Restaurante" : "Hospedagem";
  const goalRows = (): GoalRow[] => goals.filter(g => g.active).map(g => {
    const metric = g.metric as GoalMetric, actual = goalActual(g, movements, events, today, goalExtra), p = goalProgress({ metric, target: Number(g.target), starts_on: g.starts_on, ends_on: g.ends_on }, actual, today);
    return { name: g.name, metric, target: Number(g.target), period: g.period, starts_on: g.starts_on, ends_on: g.ends_on, actual, percent: p.percent, status: p.status, remaining: p.remaining, projection: p.projection, perDay: p.perDay };
  });
  const generate = async (kind: "full" | "monthly" | "yearly") => {
    if (kind === "full" && (!valid || picked.size === 0)) { toast.error("Escolha um período válido e ao menos um indicador."); return; }
    setBusy(true);
    try {
      const [{ buildReportPdf }, logo] = await Promise.all([import("@/lib/report-pdf"), supabase.from("organizations").select("logo_data").eq("id", org).maybeSingle()]);
      const rows = goalRows();
      const sections = kind === "full"
        ? options.filter(o => picked.has(o.key)).flatMap(o => COMMON_SECTIONS.some(c => c.key === o.key) ? commonSections(o.key, { movements, events, countLabel, from, to, today, goals: rows }) : buildExtra(o.key, from, to, today))
        : goalsReport(rows, kind);
      const doc = buildReportPdf({ company: name, service: serviceName, logo: logo.data?.logo_data ?? null, generatedAt: new Date(),
        title: kind === "full" ? "Relatório gerencial" : kind === "monthly" ? "Relatório de metas mensais" : "Relatório de metas anuais",
        period: kind === "full" ? `${dateBr(from)} a ${dateBr(to)}` : `Metas cadastradas até ${dateBr(today)}`, sections });
      doc.save(kind === "full" ? `contiva-relatorio-${slug(name)}-${from}-a-${to}.pdf` : `contiva-metas-${kind === "monthly" ? "mensais" : "anuais"}-${slug(name)}-${today}.pdf`);
      toast.success("Relatório em PDF gerado.");
    } catch { toast.error("Não foi possível gerar o PDF. Tente novamente."); }
    finally { setBusy(false); }
  };
  const month = (m: string) => { setFrom(`${m}-01`); setTo(m === cur ? today : lastDay(m)); };
  return <section className="min-w-0 space-y-4 rounded-2xl border border-border bg-card p-5">
    <div><h2 className="flex items-center gap-2 text-xl font-bold"><FileText className="h-5 w-5 text-primary" />Relatório em PDF</h2><p className="text-sm text-muted-foreground">Documento de gestão com os mesmos números dos painéis. Escolha o período e o que deve entrar.</p></div>
    <div className="biz-filters">
      <label className="grid gap-1 text-sm">De<Input aria-label="Período do PDF de" type="date" value={from} onChange={e => setFrom(e.target.value)} /></label>
      <label className="grid gap-1 text-sm">Até<Input aria-label="Período do PDF até" type="date" value={to} onChange={e => setTo(e.target.value)} /></label>
      <Button size="sm" variant="outline" onClick={() => month(cur)}>Este mês</Button><Button size="sm" variant="outline" onClick={() => month(shift(cur, -1))}>Mês anterior</Button>
      <Button size="sm" variant="outline" onClick={() => { setFrom(`${shift(cur, -2)}-01`); setTo(today); }}>3 meses</Button><Button size="sm" variant="outline" onClick={() => { setFrom(`${cur.slice(0, 4)}-01-01`); setTo(today); }}>Este ano</Button>
    </div>
    <fieldset className="space-y-2"><legend className="text-sm font-medium">Indicadores do relatório</legend>
      <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">{options.map(o => <label key={o.key} className="flex min-w-0 items-center gap-2 text-sm"><input type="checkbox" checked={picked.has(o.key)} onChange={e => { const next = new Set(picked); if (e.target.checked) next.add(o.key); else next.delete(o.key); setPicked(next); }} /><span className="min-w-0">{o.label}</span></label>)}</div>
      <div className="flex gap-3 text-xs"><button type="button" className="underline" onClick={() => setPicked(new Set(options.map(o => o.key)))}>Marcar todos</button><button type="button" className="underline" onClick={() => setPicked(new Set())}>Limpar</button></div>
    </fieldset>
    {!valid && <p className="text-sm text-destructive">A data inicial precisa ser anterior à final.</p>}
    <div className="flex flex-wrap gap-2">
      <Button disabled={busy || loading || !valid || picked.size === 0} onClick={() => void generate("full")}><FileText className="h-4 w-4" />{loading ? "Carregando dados…" : "Gerar relatório em PDF"}</Button>
      <Button variant="outline" disabled={busy} onClick={() => void generate("monthly")}><Target className="h-4 w-4" />Metas mensais em PDF</Button>
      <Button variant="outline" disabled={busy} onClick={() => void generate("yearly")}><Target className="h-4 w-4" />Metas anuais em PDF</Button>
    </div>
  </section>;
}
export function ReportBuilder(props: Props) {
  return <Suspense fallback={<p className="py-4 text-sm text-muted-foreground">Carregando relatório em PDF…</p>}><Builder {...props} /></Suspense>;
}
