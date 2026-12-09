import { Suspense, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight, Wallet, TrendingUp } from "lucide-react";
import { cashflowOptions } from "./BusinessCashflow";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { financialDashboard, valueChange } from "@/lib/business-dashboard";
import { brl } from "@/lib/hosp";
import type { CashMovement } from "@/lib/business-cashflow";
import { restaurantDay } from "@/lib/restaurant";

const dateLabel = (date: string) => date.split("-").reverse().join("/");
const monthLabel = (month: string) => new Date(`${month}-01T12:00:00Z`).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
const tooltipStyle = { background: "var(--popover)", color: "var(--popover-foreground)", border: "1px solid var(--border)", borderRadius: 8 };
const compactMoney = (value: number) => new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 }).format(value);
type Props = { org: string; service: "restaurant" | "hospitality"; onCashflow: () => void };

function Change({ current, previous }: { current: number; previous: number }) {
  const change = valueChange(current, previous);
  return <span className="text-xs text-muted-foreground">{change.percent === null ? (current === 0 ? "Sem movimento nos dois períodos" : "Sem base percentual no mês anterior") : `${change.percent > 0 ? "+" : ""}${change.percent.toLocaleString("pt-BR")}% em relação ao mês anterior`}</span>;
}

function Dashboard({ org, service, onCashflow }: Props) {
  const { data: movements } = useSuspenseQuery(cashflowOptions(org, service));
  const today = service === "restaurant" ? restaurantDay() : new Date().toISOString().slice(0, 10);
  const currentMonth = today.slice(0, 7);
  const [month, setMonth] = useState(currentMonth);
  const [detail, setDetail] = useState<{ title: string; rows: CashMovement[] } | null>(null);
  const valid = /^\d{4}-\d{2}$/.test(month) && Number(month.slice(0, 4)) >= 1900 && Number(month.slice(5)) >= 1 && Number(month.slice(5)) <= 12 && month <= currentMonth;
  const data = financialDashboard(movements, valid ? month : currentMonth, today);
  const shiftMonth = (offset: number) => {
    const date = new Date(`${valid ? month : currentMonth}-01T12:00:00Z`);
    date.setUTCMonth(date.getUTCMonth() + offset);
    setMonth(date.toISOString().slice(0, 7));
  };
  const cards = [
    { title: "Entradas realizadas", value: data.current.incoming, previous: data.previous.incoming, icon: ArrowDownLeft, rows: data.rows.filter(m => m.direction === "in"), tone: "text-primary" },
    { title: "Saídas realizadas", value: data.current.outgoing, previous: data.previous.outgoing, icon: ArrowUpRight, rows: data.rows.filter(m => m.direction === "out"), tone: "text-destructive" },
    { title: "Resultado de caixa", value: data.current.net, previous: data.previous.net, icon: TrendingUp, rows: data.rows, tone: data.current.net < 0 ? "text-destructive" : "text-primary" },
    { title: "Pendências do mês", value: data.planned.outgoing, previous: null, icon: Wallet, rows: data.pending, tone: "text-foreground" },
  ];
  return <section className="min-w-0 space-y-6 py-3">
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 sm:flex sm:flex-wrap sm:justify-between"><div><p className="mb-1 text-xs font-medium uppercase text-muted-foreground">{monthLabel(valid ? month : currentMonth)}</p><h2 className="text-xl font-bold">Painel financeiro</h2></div><Button variant="outline" onClick={onCashflow}><Wallet className="h-4 w-4" />Fluxo de caixa</Button></header>
    <div className="biz-filters biz-month-filter"><Button variant="outline" size="icon" aria-label="Mês anterior" title="Mês anterior" onClick={() => shiftMonth(-1)}><ChevronLeft className="h-4 w-4" /></Button><label className="min-w-0 items-center gap-2 text-sm">Mês<Input type="month" min="1900-01" max={currentMonth} value={month} onChange={e => setMonth(e.target.value)} /></label><Button variant="outline" size="icon" disabled={!valid || month >= currentMonth} aria-label="Próximo mês" title="Próximo mês" onClick={() => shiftMonth(1)}><ChevronRight className="h-4 w-4" /></Button><Button variant="ghost" onClick={() => setMonth(currentMonth)}>Este mês</Button></div>
    {!valid ? <p className="text-sm text-destructive">Selecione um mês válido até o mês atual.</p> : <>
      <p className="text-xs text-muted-foreground">{dateLabel(data.window.start)} a {dateLabel(data.window.cutoff)} · Comparação: {dateLabel(data.window.previousStart)} a {dateLabel(data.window.previousCutoff)}</p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{cards.map(card => <Button key={card.title} variant="outline" className="biz-metric h-auto min-h-36 min-w-0 flex-col rounded-2xl items-start justify-start gap-3 whitespace-normal p-4 text-left" onClick={() => setDetail({ title: card.title, rows: card.rows })}><span className="flex w-full items-center justify-between gap-2 text-sm text-muted-foreground">{card.title}<card.icon className={`h-4 w-4 shrink-0 ${card.tone}`} /></span><strong className={`break-words text-xl ${card.tone}`}>{brl(card.value)}</strong>{card.previous === null ? <span className="text-xs text-muted-foreground">A pagar · A receber {brl(data.planned.incoming)}</span> : <Change current={card.value} previous={card.previous} />}</Button>)}</div>
      <div className="grid min-w-0 gap-4 xl:grid-cols-2">
        <section className="biz-panel min-w-0 space-y-4"><h3 className="font-semibold">Entradas e saídas por dia</h3><div className="flex gap-4 text-xs text-muted-foreground"><span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-chart-1" />Entradas</span><span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-chart-4" />Saídas</span></div><div className="h-64 w-full" role="img" aria-label="Gráfico de entradas e saídas realizadas por dia"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.days} margin={{ left: 0, right: 8, bottom: 0, top: 8 }}><CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="day" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={18} /><YAxis tickFormatter={compactMoney} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} width={48} tickLine={false} axisLine={false} /><Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--muted)" }} formatter={(value: number) => brl(value)} labelFormatter={day => `Dia ${day}`} /><Bar name="Entradas" dataKey="incoming" fill="var(--chart-1)" radius={[3, 3, 0, 0]} isAnimationActive={false} /><Bar name="Saídas" dataKey="outgoing" fill="var(--chart-4)" radius={[3, 3, 0, 0]} isAnimationActive={false} /></BarChart></ResponsiveContainer></div></section>
        <section className="biz-panel min-w-0 space-y-4"><h3 className="font-semibold">Resultado de caixa acumulado</h3><p className="text-xs text-muted-foreground">Entradas menos saídas realizadas no mês</p><div className="h-64 w-full" role="img" aria-label="Gráfico do resultado de caixa acumulado no mês"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data.days} margin={{ left: 0, right: 8, bottom: 0, top: 8 }}><CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="day" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={18} /><YAxis tickFormatter={compactMoney} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} width={48} tickLine={false} axisLine={false} /><Tooltip contentStyle={tooltipStyle} formatter={(value: number) => brl(value)} labelFormatter={day => `Dia ${day}`} /><Area name="Resultado acumulado" dataKey="cumulative" type="linear" stroke="var(--chart-2)" fill="var(--chart-1)" fillOpacity={0.15} strokeWidth={2} isAnimationActive={false} /></AreaChart></ResponsiveContainer></div></section>
      </div>
      {!data.rows.length && <p className="text-sm text-muted-foreground">Nenhum recebimento ou pagamento registrado neste período.</p>}
      <section className="biz-panel space-y-4"><h3 className="font-semibold">Comparação com o mês anterior</h3><div className="biz-table"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left"><th className="p-3 pl-0">Indicador</th><th className="p-3 text-right">Mês selecionado</th><th className="p-3 text-right">Mês anterior</th><th className="p-3 text-right">Diferença</th></tr></thead><tbody>{cards.filter(c => c.previous !== null).map(card => <tr key={card.title} className="border-b border-border"><th className="p-3 pl-0 text-left font-medium">{card.title}</th><td className="whitespace-nowrap p-3 text-right font-semibold">{brl(card.value)}</td><td className="whitespace-nowrap p-3 text-right text-muted-foreground">{brl(card.previous ?? 0)}</td><td className="whitespace-nowrap p-3 text-right">{brl(valueChange(card.value, card.previous ?? 0).delta)}</td></tr>)}</tbody></table></div></section>
    </>}
    <Dialog open={detail !== null} onOpenChange={open => { if (!open) setDetail(null); }}><DialogContent className="max-h-[85vh] overflow-y-auto"><DialogHeader><DialogTitle>{detail?.title}</DialogTitle><DialogDescription>{monthLabel(valid ? month : currentMonth)}</DialogDescription></DialogHeader><div className="divide-y divide-border">{!detail?.rows.length ? <p className="py-4 text-sm text-muted-foreground">Nenhum lançamento.</p> : detail.rows.map(row => <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="break-words text-sm font-medium">{row.description}</p><p className="text-xs text-muted-foreground">{dateLabel(row.date)} · {row.source} · {row.state === "actual" ? "Realizado" : "Previsto"}</p></div><strong className={`text-sm ${row.direction === "in" ? "text-primary" : "text-destructive"}`}>{row.direction === "in" ? "+" : "−"}{brl(row.amount)}</strong></div>)}</div><Button variant="outline" onClick={() => { setDetail(null); onCashflow(); }}>Abrir fluxo de caixa</Button></DialogContent></Dialog>
  </section>;
}

export function BusinessDashboard(props: Props) {
  return <Suspense fallback={<p className="py-6 text-muted-foreground">Carregando painel financeiro…</p>}><Dashboard {...props} /></Suspense>;
}