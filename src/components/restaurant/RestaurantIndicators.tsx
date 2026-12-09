import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Compare, Fact, Panel, brDate, chartTooltip, compact, monthLong, monthShort, pct } from "@/components/BusinessTrends";
import { restSettingsOptions } from "./Pricing";
import { indicatorsOptions } from "./queries";
import { cmvByMonth, cmvPeriod, serviceTimes } from "@/lib/restaurant-insights";
import { restaurantCostVisible } from "@/lib/restaurant-performance";
import { restaurantMoney as money, restaurantPermissions } from "@/lib/restaurant";

const mins = (n: number | null) => n === null ? "Sem dados" : n >= 60 ? `${Math.floor(n / 60)} h ${Math.round(n % 60)} min` : `${n.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} min`;
const shift = (d: string, n: number) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
export function RestaurantIndicators({ org, role }: { org: string; role: string | null }) {
  const qc = useQueryClient(), costVisible = restaurantCostVisible(role), manage = restaurantPermissions(role).manage;
  const today = new Date().toLocaleDateString("en-CA");
  const [start, setStart] = useState(`${today.slice(0, 7)}-01`), [end, setEnd] = useState(today), [late, setLate] = useState("30");
  const settings = useQuery(restSettingsOptions(org));
  useEffect(() => { if (settings.data) setLate(String(settings.data.lateAfter)); }, [settings.data]);
  const q = useQuery(indicatorsOptions(org, costVisible));
  if (q.isPending) return <p className="py-6 text-muted-foreground">Carregando indicadores…</p>;
  if (q.error || !q.data) return <div className="space-y-3 py-6"><p className="text-destructive">Não foi possível carregar os indicadores.</p><Button variant="outline" onClick={() => void q.refetch()}>Tentar novamente</Button></div>;
  const valid = !!start && !!end && start <= end;
  const length = valid ? Math.round((Date.parse(`${end}T12:00:00Z`) - Date.parse(`${start}T12:00:00Z`)) / 864e5) + 1 : 1;
  const prevEnd = shift(start || today, -1), prevStart = shift(prevEnd, -(length - 1));
  const lateAfter = settings.data?.lateAfter ?? 30, now = new Date().toISOString();
  const t = serviceTimes(q.data.orders, start, end, now, lateAfter), p = serviceTimes(q.data.orders, prevStart, prevEnd, now, lateAfter);
  const cmv = cmvPeriod(q.data.costs, start, end), cmvPrev = cmvPeriod(q.data.costs, prevStart, prevEnd);
  const months = cmvByMonth(q.data.costs).slice(-12);
  const saveLate = async () => {
    const n = Math.trunc(Number(late));
    if (!(n >= 1 && n <= 1440)) { toast.error("Informe entre 1 e 1440 minutos."); return; }
    const r = await supabase.from("rest_settings").upsert({ org_id: org, late_after_minutes: n, updated_at: new Date().toISOString() }, { onConflict: "org_id" });
    if (r.error) { toast.error("Não foi possível salvar."); return; }
    toast.success("Tempo limite atualizado."); await qc.invalidateQueries({ queryKey: ["rest-settings", org] });
  };
  return <div className="min-w-0 space-y-2">
    <div className="biz-filters"><label className="grid gap-1 text-sm">Indicadores de<Input type="date" value={start} onChange={e => setStart(e.target.value)} /></label><label className="grid gap-1 text-sm">Até<Input type="date" value={end} onChange={e => setEnd(e.target.value)} /></label><Button variant="outline" onClick={() => { setStart(today); setEnd(today); }}>Hoje</Button><Button variant="outline" onClick={() => { setStart(shift(today, -6)); setEnd(today); }}>7 dias</Button><Button variant="outline" onClick={() => { setStart(`${today.slice(0, 7)}-01`); setEnd(today); }}>Este mês</Button></div>
    {!valid ? <p className="text-sm text-destructive">Escolha um período válido.</p> : <>
      <Panel title="Tempo de atendimento" note={`Pedidos criados de ${brDate(start)} a ${brDate(end)}, comparados aos ${length} dia(s) anteriores (${brDate(prevStart)} a ${brDate(prevEnd)}). Horários registrados automaticamente a cada mudança de status.`}>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {t.service !== null && p.service !== null ? <Compare label="Tempo médio de atendimento" current={t.service} previous={p.service} format={mins} goodWhenUp={false} /> : <Metric label="Tempo médio de atendimento" value={mins(t.service)} note={t.service === null ? "Nenhum pedido concluído no período" : "Sem pedidos no período anterior para comparar"} />}
          {t.preparation !== null && p.preparation !== null ? <Compare label="Tempo médio de preparo" current={t.preparation} previous={p.preparation} format={mins} goodWhenUp={false} /> : <Metric label="Tempo médio de preparo" value={mins(t.preparation)} note={t.preparation === null ? "Nenhum pedido com preparo concluído" : "Sem base no período anterior"} />}
          <Metric label="Pedidos em andamento" value={String(t.active)} note="Agora, ainda não fechados" />
          <Metric label="Pedidos atrasados" value={String(t.late)} note={`Há mais de ${lateAfter} min sem serem servidos`} tone={t.late ? "text-destructive" : ""} />
        </div>
        <p className="text-xs text-muted-foreground">Atendimento: da criação do pedido até ser servido (ou fechado). Preparo: do envio para preparo até ficar pronto. Base: {t.serviceCount} pedido(s) concluído(s) e {t.preparationCount} com preparo registrado, de {t.orders} no período.</p>
        {manage && <div className="flex flex-wrap items-end gap-2"><label className="grid gap-1 text-sm">Considerar atrasado após (minutos)<Input className="w-32" type="number" min="1" max="1440" value={late} onChange={e => setLate(e.target.value)} /></label><Button variant="outline" disabled={Number(late) === lateAfter} onClick={() => void saveLate()}>Salvar</Button></div>}
      </Panel>
      {costVisible && <Panel title="CMV — Custo da Mercadoria Vendida" note="Custo dos ingredientes que saíram do estoque para os pedidos fechados, registrado no fechamento de cada venda.">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Compare label="CMV total" current={cmv.cost} previous={cmvPrev.cost} format={money} goodWhenUp={false} />
          {cmv.percent !== null && cmvPrev.percent !== null ? <Compare label="CMV sobre o faturamento" current={cmv.percent} previous={cmvPrev.percent} format={pct} goodWhenUp={false} /> : <Metric label="CMV sobre o faturamento" value={cmv.percent === null ? "Sem dados" : pct(cmv.percent)} note="Sobre as vendas com custo registrado" />}
          <Metric label="Faturamento com custo registrado" value={money(cmv.coveredRevenue)} note={`de ${money(cmv.revenue)} vendidos no período`} />
          <Metric label="Vendas sem custo registrado" value={String(cmv.missing)} note={cmv.missing ? "Produtos sem ficha técnica: não entram no CMV" : "Todas as vendas têm custo"} tone={cmv.missing ? "text-destructive" : ""} />
        </div>
        {cmv.missing > 0 && cmv.percentOfAll !== null && <p className="text-sm text-muted-foreground">Sobre todo o faturamento do período o CMV registrado representa {pct(cmv.percentOfAll)} — valor subestimado, porque parte das vendas não tem ficha técnica.</p>}
        {months.length > 0 ? <>
          <h4 className="pt-2 font-semibold">Evolução mensal do CMV</h4>
          <div className="flex gap-4 text-xs text-muted-foreground"><span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-chart-4" />CMV (R$)</span><span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-chart-2" />CMV (%)</span></div>
          <div className="h-60 w-full" role="img" aria-label="Gráfico da evolução mensal do CMV"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={months.map(m => ({ label: monthShort(m.month), cost: m.cost, percent: m.percent }))} margin={{ left: 0, right: 0, top: 8, bottom: 0 }}><CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="label" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} /><YAxis yAxisId="l" tickFormatter={compact} width={44} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} /><YAxis yAxisId="r" orientation="right" tickFormatter={v => `${v}%`} width={40} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} /><Tooltip contentStyle={chartTooltip} cursor={{ fill: "var(--muted)" }} formatter={(v: number, name: string) => name === "CMV (%)" ? pct(v) : money(v)} /><Bar yAxisId="l" name="CMV (R$)" dataKey="cost" fill="var(--chart-4)" radius={[3, 3, 0, 0]} maxBarSize={56} isAnimationActive={false} /><Line yAxisId="r" name="CMV (%)" dataKey="percent" type="linear" stroke="var(--chart-2)" strokeWidth={2} dot={{ r: 3 }} connectNulls={false} isAnimationActive={false} /></ComposedChart></ResponsiveContainer></div>
          <div className="biz-table"><table className="w-full text-sm"><thead><tr className="text-left"><th className="p-3">Mês</th><th className="p-3 text-right">CMV</th><th className="p-3 text-right">Faturamento com custo</th><th className="p-3 text-right">CMV %</th><th className="p-3 text-right">Vendas sem custo</th></tr></thead><tbody>{[...months].reverse().map(m => <tr key={m.month} className="border-t border-border"><th className="p-3 text-left font-medium capitalize">{monthLong(m.month)}</th><td className="whitespace-nowrap p-3 text-right">{money(m.cost)}</td><td className="whitespace-nowrap p-3 text-right">{money(m.revenue)}</td><td className="p-3 text-right font-semibold">{m.percent === null ? "—" : pct(m.percent)}</td><td className="p-3 text-right">{m.missing}</td></tr>)}</tbody></table></div>
        </> : <p className="text-sm text-muted-foreground">Ainda não há vendas fechadas com custo registrado.</p>}
        <div className="grid grid-cols-2 gap-3"><Fact label="Custo registrado" value="Baixas reais de estoque de cada pedido" /><Fact label="Custo estimado" value="Veja em Precificação: custo atual da ficha técnica" /></div>
      </Panel>}
    </>}
  </div>;
}
const Metric = ({ label, value, note, tone }: { label: string; value: string; note: string; tone?: string }) => <div className="biz-metric min-w-0 rounded-2xl border border-border p-4"><p className="text-sm text-muted-foreground">{label}</p><p className={`mt-2 break-words text-xl font-bold ${tone ?? ""}`}>{value}</p><p className="mt-2 text-xs text-muted-foreground">{note}</p></div>;
