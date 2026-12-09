import { Suspense, useState, type ReactNode } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Minus } from "lucide-react";
import { cashflowOptions } from "./BusinessCashflow";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { valueChange } from "@/lib/business-dashboard";
import { monthComparison, monthlySeries, shiftMonth, yearComparison, yearlySeries, yearsAvailable, type TrendEvent } from "@/lib/business-trends";
import { restaurantDay } from "@/lib/restaurant";
import { brl } from "@/lib/hosp";
import type { CashMovement } from "@/lib/business-cashflow";

export const monthShort = (m: string) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString("pt-BR", { month: "short", year: "2-digit", timeZone: "UTC" }).replace(". de ", "/").replace(".", "");
export const monthLong = (m: string) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
export const brDate = (d: string) => d.split("-").reverse().join("/");
export const pct = (n: number, digits = 1) => `${n.toLocaleString("pt-BR", { maximumFractionDigits: digits })}%`;
export const chartTooltip = { background: "var(--popover)", color: "var(--popover-foreground)", border: "1px solid var(--border)", borderRadius: 8 };
export const compact = (value: number) => new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 }).format(value);
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Sales of the restaurant are the closed orders already present in the cashflow rows. */
export const salesEvents = (movements: CashMovement[]): TrendEvent[] => movements.filter(m => m.id.startsWith("sale:")).map(m => ({ date: m.date, amount: m.amount }));

/** Growth badge. `goodWhenUp` false paints an increase as a warning (expenses). */
export function Delta({ current, previous, goodWhenUp = true }: { current: number; previous: number; goodWhenUp?: boolean }) {
  const change = valueChange(current, previous);
  if (change.percent === null) return <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Minus className="h-3 w-3" />{current === 0 ? "Sem movimento" : "Sem base de comparação"}</span>;
  const up = change.percent > 0, flat = change.percent === 0, good = flat ? null : up === goodWhenUp;
  const Icon = flat ? ArrowRight : up ? ArrowUpRight : ArrowDownRight;
  return <span className={`inline-flex items-center gap-1 text-xs font-semibold ${good === null ? "text-muted-foreground" : good ? "text-primary" : "text-destructive"}`}><Icon className="h-3.5 w-3.5" />{up ? "+" : ""}{pct(change.percent)} <span className="font-normal text-muted-foreground">{flat ? "estável" : up ? "de crescimento" : "de redução"}</span></span>;
}
export function Compare({ label, current, previous, format, goodWhenUp = true }: { label: string; current: number; previous: number; format: (n: number) => string; goodWhenUp?: boolean }) {
  return <div className="biz-metric min-w-0 rounded-2xl border border-border p-4"><p className="text-sm text-muted-foreground">{label}</p>
    <p className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1"><span className="text-sm text-muted-foreground">{format(previous)}</span><ArrowRight className="h-3.5 w-3.5 shrink-0 self-center text-muted-foreground" /><strong className="break-words text-xl">{format(current)}</strong></p>
    <p className="mt-2"><Delta current={current} previous={previous} goodWhenUp={goodWhenUp} /></p></div>;
}
export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: [T, string][]; label: string }) {
  return <div className="flex flex-wrap gap-1" role="group" aria-label={label}>{options.map(([v, l]) => <Button key={v} size="sm" variant={value === v ? "default" : "outline"} aria-pressed={value === v} onClick={() => onChange(v)}>{l}</Button>)}</div>;
}
export const Panel = ({ title, note, action, children }: { title: string; note?: ReactNode; action?: ReactNode; children: ReactNode }) =>
  <section className="biz-panel min-w-0 space-y-4"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h3 className="text-lg font-semibold">{title}</h3>{note && <p className="text-sm text-muted-foreground">{note}</p>}</div>{action}</div>{children}</section>;

type Props = { org: string; service: "restaurant" | "hospitality"; events?: TrendEvent[]; countLabel: string };
const selectClass = "h-9 rounded-md border border-input bg-background px-2 text-sm";

function Trends({ org, service, events: given, countLabel }: Props) {
  const { data: movements } = useSuspenseQuery(cashflowOptions(org, service));
  const events = given ?? salesEvents(movements);
  const today = service === "restaurant" ? restaurantDay() : new Date().toLocaleDateString("en-CA"), cur = today.slice(0, 7), year = Number(today.slice(0, 4));
  const [month, setMonth] = useState(cur);
  const [view, setView] = useState<"12" | "24" | "year" | "range">("12");
  const [from, setFrom] = useState(shiftMonth(cur, -5)), [to, setTo] = useState(cur);
  const years = yearsAvailable(movements, events, today);
  const [ya, setYa] = useState(year), [yb, setYb] = useState(year - 1);
  const validMonth = /^\d{4}-\d{2}$/.test(month) && month <= cur ? month : cur;
  const mc = monthComparison(movements, events, validMonth, today);
  const rangeOk = /^\d{4}-\d{2}$/.test(from) && /^\d{4}-\d{2}$/.test(to) && from <= to;
  const series = view === "range" ? monthlySeries(movements, events, rangeOk ? from : cur, rangeOk ? to : cur, today) : monthlySeries(movements, events, shiftMonth(cur, view === "24" ? -23 : -11), cur, today);
  const annual = yearlySeries(movements, events, today);
  const yc = yearComparison(movements, events, ya, yb, today);
  const chart = series.rows.map(r => ({ label: monthShort(r.month), value: r.known ? r.revenue : null, partial: r.partial }));
  const noHistory = series.rows.filter(r => !r.known).length;
  const trend = { up: "Tendência de crescimento", down: "Tendência de redução", flat: "Estável" } as const;
  const yearOptions = [...new Set([...years, year - 1])].sort((a, b) => b - a);
  const rows: [string, number, number, (n: number) => string, boolean][] = [["Faturamento", yc.a.revenue, yc.b.revenue, brl, true], ["Despesas", yc.a.expenses, yc.b.expenses, brl, false], ["Lucro", yc.a.result, yc.b.result, brl, true], [countLabel, yc.a.count, yc.b.count, n => n.toLocaleString("pt-BR"), true], ["Ticket médio", yc.a.ticket, yc.b.ticket, brl, true]];
  return <div className="min-w-0 space-y-2">
    <Panel title="Comparativo mensal" note={`${brDate(mc.window.start)} a ${brDate(mc.window.cutoff)} comparado a ${brDate(mc.window.previousStart)} a ${brDate(mc.window.previousCutoff)}${mc.window.partial ? " · mês em andamento, mesmos dias corridos" : ""}`}
      action={<label className="flex items-center gap-2 text-sm">Mês<Input className="w-40" type="month" max={cur} value={month} onChange={e => setMonth(e.target.value)} /></label>}>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Compare label="Faturamento" current={mc.current.revenue} previous={mc.previous.revenue} format={brl} />
        <Compare label="Despesas" current={mc.current.expenses} previous={mc.previous.expenses} format={brl} goodWhenUp={false} />
        <Compare label="Lucro" current={mc.current.result} previous={mc.previous.result} format={brl} />
        <Compare label={countLabel} current={mc.current.count} previous={mc.previous.count} format={n => n.toLocaleString("pt-BR")} />
        <Compare label="Ticket médio" current={mc.current.ticket} previous={mc.previous.ticket} format={brl} />
      </div>
    </Panel>

    <Panel title="Evolução do faturamento" note="Dinheiro que de fato entrou em cada período."
      action={<Segmented label="Período do gráfico" value={view} onChange={setView} options={[["12", "12 meses"], ["24", "24 meses"], ["year", "Por ano"], ["range", "Intervalo"]]} />}>
      {view === "range" && <div className="biz-filters"><label className="grid gap-1 text-sm">De<Input type="month" max={cur} value={from} onChange={e => setFrom(e.target.value)} /></label><label className="grid gap-1 text-sm">Até<Input type="month" max={cur} value={to} onChange={e => setTo(e.target.value)} /></label></div>}
      {view === "range" && !rangeOk ? <p className="text-sm text-destructive">Escolha um intervalo válido.</p> : view === "year" ? <>
        <div className="h-64 w-full" role="img" aria-label="Gráfico de faturamento por ano"><ResponsiveContainer width="100%" height="100%"><BarChart data={annual.rows.map(r => ({ label: String(r.year), value: r.revenue, partial: r.partial }))} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}><CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="label" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} /><YAxis tickFormatter={compact} width={48} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} /><Tooltip contentStyle={chartTooltip} cursor={{ fill: "var(--muted)" }} formatter={(v: number) => brl(v)} /><Bar name="Faturamento" dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={72} isAnimationActive={false}>{annual.rows.map(r => <Cell key={r.year} fill="var(--chart-1)" fillOpacity={r.partial ? 0.45 : 1} />)}</Bar></BarChart></ResponsiveContainer></div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3"><Fact label="Melhor ano" value={annual.best ? `${annual.best.year} · ${brl(annual.best.revenue)}` : "—"} /><Fact label="Média anual (anos encerrados)" value={annual.average === null ? "Ainda sem ano encerrado" : brl(annual.average)} /><Fact label="Anos com registros" value={String(annual.rows.length)} /></div>
        <div className="biz-table"><table className="w-full text-sm"><thead><tr className="text-left"><th className="p-3">Ano</th><th className="p-3 text-right">Faturamento</th><th className="p-3 text-right">Despesas</th><th className="p-3 text-right">Lucro</th><th className="p-3 text-right">Variação</th></tr></thead><tbody>{annual.rows.map(r => <tr key={r.year} className="border-t border-border"><th className="p-3 text-left font-medium">{r.year}{r.partial && <span className="block text-xs font-normal text-muted-foreground">Em andamento até {brDate(today)}</span>}</th><td className="whitespace-nowrap p-3 text-right">{brl(r.revenue)}</td><td className="whitespace-nowrap p-3 text-right">{brl(r.expenses)}</td><td className="whitespace-nowrap p-3 text-right">{brl(r.result)}</td><td className="whitespace-nowrap p-3 text-right">{r.change === null ? "—" : `${r.change > 0 ? "+" : ""}${pct(r.change)}`}{r.partial && r.change !== null && <span className="block text-xs text-muted-foreground">mesmo período do ano anterior</span>}</td></tr>)}</tbody></table></div>
      </> : <>
        <div className="h-64 w-full" role="img" aria-label="Gráfico de faturamento por mês"><ResponsiveContainer width="100%" height="100%"><BarChart data={chart} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}><CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="label" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={12} /><YAxis tickFormatter={compact} width={48} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} /><Tooltip contentStyle={chartTooltip} cursor={{ fill: "var(--muted)" }} formatter={(v: number) => brl(v)} /><Bar name="Faturamento" dataKey="value" radius={[3, 3, 0, 0]} isAnimationActive={false}>{chart.map((r, i) => <Cell key={i} fill="var(--chart-1)" fillOpacity={r.partial ? 0.45 : 1} />)}</Bar></BarChart></ResponsiveContainer></div>
        <p className="text-xs text-muted-foreground">Barra mais clara: mês em andamento.{noHistory > 0 && ` ${noHistory} ${noHistory === 1 ? "mês aparece vazio" : "meses aparecem vazios"} porque ainda não havia registros no sistema — não significa faturamento zero.`}</p>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Fact label="Melhor mês" value={series.best ? `${monthShort(series.best.month)} · ${brl(series.best.revenue)}` : "—"} /><Fact label="Pior mês" value={series.worst && series.closedMonths > 1 ? `${monthShort(series.worst.month)} · ${brl(series.worst.revenue)}` : "—"} /><Fact label="Média mensal" value={series.closedMonths ? brl(series.average) : "—"} /><Fact label="Tendência" value={series.trend ? trend[series.trend] : "Histórico insuficiente"} /></div>
        <p className="text-xs text-muted-foreground">Melhor, pior, média e tendência consideram só meses encerrados com registros ({series.closedMonths}).</p>
        <div className="biz-table"><table className="w-full text-sm"><thead><tr className="text-left"><th className="p-3">Mês</th><th className="p-3 text-right">Faturamento</th><th className="p-3 text-right">Despesas</th><th className="p-3 text-right">Lucro</th><th className="p-3 text-right">Variação do faturamento</th></tr></thead><tbody>{[...series.rows].reverse().filter(r => r.known).map(r => <tr key={r.month} className="border-t border-border"><th className="p-3 text-left font-medium capitalize">{monthLong(r.month)}{r.partial && <span className="block text-xs font-normal normal-case text-muted-foreground">Em andamento</span>}</th><td className="whitespace-nowrap p-3 text-right">{brl(r.revenue)}</td><td className="whitespace-nowrap p-3 text-right">{brl(r.expenses)}</td><td className={`whitespace-nowrap p-3 text-right ${r.result < 0 ? "text-destructive" : ""}`}>{brl(r.result)}</td><td className="whitespace-nowrap p-3 text-right">{r.partial ? "—" : r.change === null ? "—" : `${r.change > 0 ? "+" : ""}${pct(r.change)}`}</td></tr>)}</tbody></table></div>
        {!series.rows.some(r => r.known) && <p className="text-sm text-muted-foreground">Ainda não há registros neste intervalo.</p>}
      </>}
    </Panel>

    <Panel title="Comparativo anual" note={yc.partial ? `Comparando 01/01 a ${yc.until.split("-").reverse().join("/")} de cada ano, porque ${year} ainda está em andamento.` : "Anos completos."}
      action={<div className="flex flex-wrap items-center gap-2 text-sm"><select aria-label="Ano analisado" className={selectClass} value={ya} onChange={e => setYa(Number(e.target.value))}>{yearOptions.map(y => <option key={y} value={y}>{y}</option>)}</select>comparado a<select aria-label="Ano de comparação" className={selectClass} value={yb} onChange={e => setYb(Number(e.target.value))}>{yearOptions.map(y => <option key={y} value={y}>{y}</option>)}</select></div>}>
      {ya === yb ? <p className="text-sm text-muted-foreground">Escolha dois anos diferentes.</p> : <>
        <div className="biz-table"><table className="w-full text-sm"><thead><tr className="text-left"><th className="p-3">Indicador</th><th className="p-3 text-right">{yb}</th><th className="p-3 text-right">{ya}</th><th className="p-3 text-right">Variação</th></tr></thead><tbody>{rows.map(([label, a, b, format, good]) => <tr key={label} className="border-t border-border"><th className="p-3 text-left font-medium">{label}</th><td className="whitespace-nowrap p-3 text-right text-muted-foreground">{format(b)}</td><td className="whitespace-nowrap p-3 text-right font-semibold">{format(a)}</td><td className="whitespace-nowrap p-3 text-right"><Delta current={a} previous={b} goodWhenUp={good} /></td></tr>)}</tbody></table></div>
        <div className="flex gap-4 text-xs text-muted-foreground"><span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-chart-1" />{ya}</span><span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-chart-5" />{yb}</span></div>
        <div className="h-56 w-full" role="img" aria-label={`Faturamento mensal de ${ya} e ${yb}`}><ResponsiveContainer width="100%" height="100%"><LineChart data={yc.months.map(m => ({ label: MONTHS[m.month - 1], a: m.a, b: m.b }))} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}><CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="label" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} /><YAxis tickFormatter={compact} width={48} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} /><Tooltip contentStyle={chartTooltip} formatter={(v: number) => brl(v)} /><Line name={String(ya)} dataKey="a" type="linear" stroke="var(--chart-1)" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} /><Line name={String(yb)} dataKey="b" type="linear" stroke="var(--chart-5)" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} /></LineChart></ResponsiveContainer></div>
      </>}
    </Panel>
  </div>;
}
export const Fact = ({ label, value, tone }: { label: string; value: ReactNode; tone?: string }) => <div className="min-w-0 border-l-2 border-primary pl-3"><p className="text-xs text-muted-foreground">{label}</p><p className={`break-words font-semibold ${tone ?? ""}`}>{value}</p></div>;

export function BusinessTrends(props: Props) {
  return <Suspense fallback={<p className="py-6 text-muted-foreground">Carregando comparativos…</p>}><Trends {...props} /></Suspense>;
}
