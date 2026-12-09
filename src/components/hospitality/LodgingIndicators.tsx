import { useState } from "react";
import { Bar, CartesianGrid, Cell, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Compare, Delta, Fact, Panel, Segmented, brDate, chartTooltip, monthLong, monthShort, pct } from "@/components/BusinessTrends";
import { shiftMonth } from "@/lib/business-trends";
import { lodgingByMonth, lodgingKpis, lodgingYearComparison } from "@/lib/hosp-performance";
import { brl, type Res } from "@/lib/hosp";

type Stay = Res & { room_id: string };
const addDays = (s: string, n: number) => { const d = new Date(`${s}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const selectClass = "h-9 rounded-md border border-input bg-background px-2 text-sm";

/** Occupancy, average daily rate and revenue per available room, from the reservations on record. */
export function LodgingIndicators({ res, rooms }: { res: Stay[]; rooms: number }) {
  const today = new Date().toLocaleDateString("en-CA"), cur = today.slice(0, 7), year = Number(today.slice(0, 4));
  const [a, setA] = useState(`${cur}-01`), [b, setB] = useState(today), [span, setSpan] = useState<"12" | "24">("12");
  const [ya, setYa] = useState(year), [yb, setYb] = useState(year - 1);
  const valid = !!a && !!b && a <= b;
  const length = valid ? Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 864e5) + 1 : 1;
  const k = lodgingKpis(res, rooms, a, addDays(b, 1)), prev = lodgingKpis(res, rooms, addDays(a, -length), a);
  const months = lodgingByMonth(res, rooms, shiftMonth(cur, span === "24" ? -23 : -11), cur, today);
  const forecast = lodgingByMonth(res, rooms, cur, shiftMonth(cur, 3), today).map((m, i) => i === 0 ? { ...m, ...lodgingKpis(res, rooms, today, `${shiftMonth(cur, 1)}-01`) } : m);
  const yc = lodgingYearComparison(res, rooms, ya, yb, today);
  const first = res.filter(r => r.status !== "cancelled").reduce<number>((f, r) => Math.min(f, Number(r.check_in.slice(0, 4))), year - 1);
  const years = Array.from({ length: year - Math.min(first, year - 1) + 1 }, (_, i) => year - i);
  const chart = months.map(m => ({ label: monthShort(m.month), occupancy: m.known ? Math.round(m.occupancy * 1000) / 10 : null, adr: m.known && m.nightsSold ? m.adr : null, partial: m.partial }));
  const unknown = months.filter(m => !m.known).length;
  const yearRows: [string, number, number, (n: number) => string][] = [["Taxa de ocupação", yc.a.occupancy * 100, yc.b.occupancy * 100, pct], ["Diárias vendidas", yc.a.nightsSold, yc.b.nightsSold, n => n.toLocaleString("pt-BR")], ["Diária média (ADR)", yc.a.adr, yc.b.adr, brl], ["Receita por quarto disponível (RevPAR)", yc.a.revpar, yc.b.revpar, brl], ["Receita de hospedagem", yc.a.roomRevenue, yc.b.roomRevenue, brl]];
  return <div className="min-w-0 space-y-2">
    <Panel title="Indicadores de desempenho" note="Calculados pelas diárias das reservas não canceladas. Consumo e extras não entram.">
      <div className="biz-filters"><label className="grid gap-1 text-sm">De<Input aria-label="Indicadores de" type="date" value={a} onChange={e => setA(e.target.value)} /></label><label className="grid gap-1 text-sm">Até<Input aria-label="Indicadores até" type="date" value={b} onChange={e => setB(e.target.value)} /></label><Button variant="outline" onClick={() => { setA(`${cur}-01`); setB(today); }}>Este mês</Button><Button variant="outline" onClick={() => { setA(addDays(today, -29)); setB(today); }}>30 dias</Button><Button variant="outline" onClick={() => { setA(`${year}-01-01`); setB(today); }}>Este ano</Button></div>
      {!valid ? <p className="text-sm text-destructive">Escolha um período válido.</p> : rooms === 0 ? <p className="text-sm text-muted-foreground">Cadastre os quartos para calcular ocupação e receita por quarto.</p> : <>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Compare label="Taxa de ocupação" current={Math.round(k.occupancy * 1000) / 10} previous={Math.round(prev.occupancy * 1000) / 10} format={pct} />
          <Compare label="Diária média (ADR)" current={k.adr} previous={prev.adr} format={brl} />
          <Compare label="Receita por quarto disponível (RevPAR)" current={k.revpar} previous={prev.revpar} format={brl} />
          <Compare label="Receita de hospedagem" current={k.roomRevenue} previous={prev.roomRevenue} format={brl} />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Fact label="Quartos ocupados (diárias vendidas)" value={k.nightsSold.toLocaleString("pt-BR")} /><Fact label="Quartos disponíveis (quartos × dias)" value={k.available.toLocaleString("pt-BR")} /><Fact label="Quartos cadastrados" value={rooms} /><Fact label="Comparado a" value={`${brDate(addDays(a, -length))} a ${brDate(addDays(a, -1))}`} /></div>
        <p className="text-xs text-muted-foreground">ADR = receita das diárias ÷ diárias vendidas. RevPAR = receita das diárias ÷ quartos disponíveis no período. Ocupação = diárias vendidas ÷ quartos disponíveis.</p>
      </>}
    </Panel>
    <Panel title="Evolução mensal da ocupação" action={<Segmented label="Meses exibidos" value={span} onChange={setSpan} options={[["12", "12 meses"], ["24", "24 meses"]]} />}>
      <div className="flex gap-4 text-xs text-muted-foreground"><span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-chart-1" />Ocupação (%)</span><span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-chart-5" />Diária média (R$)</span></div>
      <div className="h-60 w-full" role="img" aria-label="Gráfico da ocupação e diária média por mês"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={chart} margin={{ left: 0, right: 0, top: 8, bottom: 0 }}><CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="label" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={12} /><YAxis yAxisId="l" domain={[0, 100]} tickFormatter={v => `${v}%`} width={40} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} /><YAxis yAxisId="r" orientation="right" width={44} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} /><Tooltip contentStyle={chartTooltip} cursor={{ fill: "var(--muted)" }} formatter={(v: number, name: string) => name.startsWith("Ocupação") ? pct(v) : brl(v)} /><Bar yAxisId="l" name="Ocupação" dataKey="occupancy" radius={[3, 3, 0, 0]} isAnimationActive={false}>{chart.map((r, i) => <Cell key={i} fill="var(--chart-1)" fillOpacity={r.partial ? 0.45 : 1} />)}</Bar><Line yAxisId="r" name="Diária média" dataKey="adr" type="linear" stroke="var(--chart-5)" strokeWidth={2} dot={{ r: 3 }} connectNulls={false} isAnimationActive={false} /></ComposedChart></ResponsiveContainer></div>
      <p className="text-xs text-muted-foreground">Barra mais clara: mês em andamento, já contando as reservas marcadas até o fim do mês.{unknown > 0 && ` ${unknown} ${unknown === 1 ? "mês aparece vazio" : "meses aparecem vazios"} por ser anterior à primeira reserva registrada.`}</p>
      <div className="biz-table"><table className="w-full text-sm"><thead><tr className="text-left"><th className="p-3">Mês</th><th className="p-3 text-right">Ocupados</th><th className="p-3 text-right">Disponíveis</th><th className="p-3 text-right">Ocupação</th><th className="p-3 text-right">ADR</th><th className="p-3 text-right">RevPAR</th></tr></thead><tbody>{[...months].reverse().filter(m => m.known).map(m => <tr key={m.month} className="border-t border-border"><th className="p-3 text-left font-medium capitalize">{monthLong(m.month)}{m.partial && <span className="block text-xs font-normal normal-case text-muted-foreground">Em andamento</span>}</th><td className="p-3 text-right">{m.nightsSold}</td><td className="p-3 text-right">{m.available}</td><td className="p-3 text-right font-semibold">{pct(m.occupancy * 100)}</td><td className="whitespace-nowrap p-3 text-right">{brl(m.adr)}</td><td className="whitespace-nowrap p-3 text-right">{brl(m.revpar)}</td></tr>)}</tbody></table></div>
      {!months.some(m => m.known) && <p className="text-sm text-muted-foreground">Ainda não há reservas registradas.</p>}
    </Panel>
    <Panel title="Previsão de ocupação" note={`Com base nas reservas já cadastradas a partir de hoje (${brDate(today)}). Novas reservas aumentam a previsão.`}>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{forecast.map((m, i) => <div key={m.month} className="biz-metric min-w-0 rounded-2xl border border-border p-4"><p className="text-sm capitalize text-muted-foreground">{i === 0 ? "Restante deste mês" : monthLong(m.month)}</p><p className="mt-2 text-xl font-bold">{pct(m.occupancy * 100)}</p><div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, m.occupancy * 100)}%` }} /></div><p className="mt-2 text-xs text-muted-foreground">{m.nightsSold} de {m.available} diárias · {brl(m.roomRevenue)} previstos</p></div>)}</div>
    </Panel>
    <Panel title="Comparativo anual da hospedagem" note={yc.partial ? `Comparando 01/01 a ${yc.until.split("-").reverse().join("/")} de cada ano, porque ${year} ainda está em andamento.` : "Anos completos."}
      action={<div className="flex flex-wrap items-center gap-2 text-sm"><select aria-label="Ano analisado da hospedagem" className={selectClass} value={ya} onChange={e => setYa(Number(e.target.value))}>{years.map(y => <option key={y} value={y}>{y}</option>)}</select>comparado a<select aria-label="Ano de comparação da hospedagem" className={selectClass} value={yb} onChange={e => setYb(Number(e.target.value))}>{years.map(y => <option key={y} value={y}>{y}</option>)}</select></div>}>
      {ya === yb ? <p className="text-sm text-muted-foreground">Escolha dois anos diferentes.</p> : <div className="biz-table"><table className="w-full text-sm"><thead><tr className="text-left"><th className="p-3">Indicador</th><th className="p-3 text-right">{yb}</th><th className="p-3 text-right">{ya}</th><th className="p-3 text-right">Variação</th></tr></thead><tbody>{yearRows.map(([label, x, y, format]) => <tr key={label} className="border-t border-border"><th className="p-3 text-left font-medium">{label}</th><td className="whitespace-nowrap p-3 text-right text-muted-foreground">{format(y)}</td><td className="whitespace-nowrap p-3 text-right font-semibold">{format(x)}</td><td className="whitespace-nowrap p-3 text-right"><Delta current={x} previous={y} /></td></tr>)}</tbody></table></div>}
    </Panel>
  </div>;
}
