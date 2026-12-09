import type { CashMovement } from "./business-cashflow";
import { valueChange } from "./business-dashboard";
import { monthComparison, monthlySeries, periodTotals, shiftMonth, yearComparison, yearlySeries, type TrendEvent } from "./business-trends";
import { GOAL_METRICS, GOAL_STATUS, type GoalMetric, type GoalStatus } from "./goals";
import { managementReport } from "./management-report";
import type { ReportSection, Tone } from "./report-pdf";

export const money = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const percent = (n: number, digits = 1) => `${n.toLocaleString("pt-BR", { maximumFractionDigits: digits })}%`;
export const dateBr = (d: string) => d.split("-").reverse().join("/");
const monthName = (m: string) => { const s = new Date(`${m}-15T12:00:00Z`).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }); return s.charAt(0).toUpperCase() + s.slice(1); };
const monthTag = (m: string) => `${["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"][Number(m.slice(5)) - 1]}/${m.slice(2, 4)}`;
export const change = (current: number, previous: number) => { const c = valueChange(current, previous); return c.percent === null ? (current === 0 && previous === 0 ? "Sem movimento" : "Sem base") : `${c.percent > 0 ? "+" : ""}${percent(c.percent)}`; };
const shiftDay = (d: string, n: number) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
export const previousPeriod = (from: string, to: string) => { const days = Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 864e5) + 1; const end = shiftDay(from, -1); return { from: shiftDay(end, -(days - 1)), to: end, days }; };

export type GoalRow = { name: string; metric: GoalMetric; target: number; period: string; starts_on: string; ends_on: string; actual: number; percent: number; status: GoalStatus; remaining: number; projection: number | null; perDay: number | null };
export const goalValue = (metric: GoalMetric, n: number) => { const unit = GOAL_METRICS[metric].unit; return unit === "money" ? money(n) : unit === "percent" ? percent(n) : n.toLocaleString("pt-BR", { maximumFractionDigits: 0 }); };
const goalTone = (s: GoalStatus): Tone => s === "reached" ? "good" : s === "missed" ? "bad" : "neutral";
export function goalSection(title: string, goals: GoalRow[], note?: string): ReportSection {
  return { kind: "progress", title, ...(note ? { note } : {}), empty: "Nenhuma meta cadastrada para este período.", items: goals.map(g => {
    const lower = GOAL_METRICS[g.metric].lowerIsBetter;
    return { name: g.name, status: GOAL_STATUS[g.status], tone: goalTone(g.status), percent: g.percent,
      detail: `${GOAL_METRICS[g.metric].label} · ${g.period === "yearly" ? "Anual" : "Mensal"} · ${dateBr(g.starts_on)} a ${dateBr(g.ends_on)}`,
      left: `Resultado: ${goalValue(g.metric, g.actual)} de ${goalValue(g.metric, g.target)} (${percent(g.percent)})`,
      right: g.perDay !== null ? `Falta ${goalValue(g.metric, g.remaining)} · ${goalValue(g.metric, g.perDay)} por dia` : lower ? (g.remaining >= 0 ? `Disponível: ${goalValue(g.metric, g.remaining)}` : `Acima do teto: ${goalValue(g.metric, -g.remaining)}`) : g.remaining > 0 ? `Falta ${goalValue(g.metric, g.remaining)}` : "Meta alcançada" };
  }) };
}
export function goalsReport(goals: GoalRow[], kind: "monthly" | "yearly"): ReportSection[] {
  const list = goals.filter(g => g.period === kind), count = (s: GoalStatus) => list.filter(g => g.status === s).length;
  const running = list.filter(g => g.status === "running" || g.status === "scheduled"), done = list.filter(g => g.status === "reached" || g.status === "missed");
  return [
    { kind: "cards", title: "Resumo das metas", items: [{ label: "Metas cadastradas", value: String(list.length) }, { label: "Atingidas", value: String(count("reached")), tone: "good" }, { label: "Em andamento", value: String(running.length) }, { label: "Não atingidas", value: String(count("missed")), tone: count("missed") ? "bad" : "neutral" }] },
    goalSection("Metas em andamento", running, "Resultado real registrado até a data de geração."),
    goalSection("Metas encerradas ou já definidas", done),
    { kind: "table", title: "Quadro geral", head: ["Meta", "Indicador", "Período", "Meta", "Resultado", "Alcançado", "Situação"], numeric: [3, 4, 5], empty: "Nenhuma meta cadastrada.",
      rows: list.map(g => [g.name, GOAL_METRICS[g.metric].label, `${dateBr(g.starts_on)} a ${dateBr(g.ends_on)}`, goalValue(g.metric, g.target), goalValue(g.metric, g.actual), percent(g.percent), GOAL_STATUS[g.status]]) },
  ];
}

export const COMMON_SECTIONS: { key: string; label: string }[] = [
  { key: "resumo", label: "Resumo executivo" }, { key: "financeiro", label: "Faturamento, despesas e lucro" }, { key: "mensal", label: "Comparativo mensal" },
  { key: "anual", label: "Comparativo anual" }, { key: "historico", label: "Evolução histórica do faturamento" }, { key: "metas", label: "Metas e resultados" },
];
/** Shared report sections, computed from the same rows the dashboards use. */
export function commonSections(key: string, o: { movements: CashMovement[]; events: TrendEvent[]; countLabel: string; from: string; to: string; today: string; goals: GoalRow[] }): ReportSection[] {
  const { movements, events, countLabel, from, to, today } = o;
  if (key === "resumo") {
    const t = periodTotals(movements, events, from, to), prev = previousPeriod(from, to), p = periodTotals(movements, events, prev.from, prev.to);
    const margin = t.revenue > 0 ? t.result / t.revenue * 100 : null;
    const lines = [`Faturamento de ${money(t.revenue)} no período (${change(t.revenue, p.revenue)} em relação aos ${prev.days} dias anteriores, ${dateBr(prev.from)} a ${dateBr(prev.to)}).`,
      `Despesas de ${money(t.expenses)} (${change(t.expenses, p.expenses)}) e lucro de ${money(t.result)}${margin === null ? "" : `, equivalente a ${percent(margin)} do faturamento`}.`,
      `${countLabel}: ${t.count.toLocaleString("pt-BR")} (${change(t.count, p.count)}), com ticket médio de ${money(t.ticket)}.`];
    return [{ kind: "cards", title: "Resumo executivo", note: "Valores realizados: dinheiro que de fato entrou e saiu no período.", items: [
      { label: "Faturamento", value: money(t.revenue), note: `${change(t.revenue, p.revenue)} vs. período anterior` }, { label: "Despesas", value: money(t.expenses), note: `${change(t.expenses, p.expenses)} vs. período anterior` },
      { label: "Lucro", value: money(t.result), tone: t.result < 0 ? "bad" : "good", note: `${change(t.result, p.result)} vs. período anterior` }, { label: "Margem de lucro", value: margin === null ? "-" : percent(margin), note: "Lucro ÷ faturamento" },
      { label: countLabel, value: t.count.toLocaleString("pt-BR"), note: `${change(t.count, p.count)} vs. período anterior` }, { label: "Ticket médio", value: money(t.ticket), note: `${change(t.ticket, p.ticket)} vs. período anterior` },
    ] }, { kind: "text", title: "Destaques", lines }];
  }
  if (key === "financeiro") {
    const r = managementReport(movements, from, to);
    return [{ kind: "table", title: "Resultado por origem", head: ["Origem", "Entradas", "Saídas", "Resultado"], rows: [...r.bySource.map(x => [x.source, money(x.in), money(x.out), money(x.result)]), ...(r.bySource.length ? [["Total", money(r.income), money(r.expenses), money(r.result)]] : [])] },
      { kind: "table", title: "Resultado por mês", head: ["Mês", "Entradas", "Saídas", "Resultado"], rows: r.byMonth.map(x => [monthName(x.month), money(x.in), money(x.out), money(x.result)]) }];
  }
  if (key === "mensal") {
    const month = to.slice(0, 7), c = monthComparison(movements, events, month, month === today.slice(0, 7) ? today : to);
    const row = (label: string, a: number, b: number, f: (n: number) => string) => [label, f(b), f(a), change(a, b)];
    return [{ kind: "table", title: "Comparativo mensal", note: `${dateBr(c.window.start)} a ${dateBr(c.window.cutoff)} comparado a ${dateBr(c.window.previousStart)} a ${dateBr(c.window.previousCutoff)}${c.window.partial ? " (mês em andamento: mesmos dias corridos)" : ""}.`,
      head: ["Indicador", monthName(shiftMonth(month, -1)), monthName(month), "Variação"], rows: [row("Faturamento", c.current.revenue, c.previous.revenue, money), row("Despesas", c.current.expenses, c.previous.expenses, money), row("Lucro", c.current.result, c.previous.result, money), row(countLabel, c.current.count, c.previous.count, n => n.toLocaleString("pt-BR")), row("Ticket médio", c.current.ticket, c.previous.ticket, money)] }];
  }
  if (key === "anual") {
    const year = Number(to.slice(0, 4)), c = yearComparison(movements, events, year, year - 1, today);
    const row = (label: string, a: number, b: number, f: (n: number) => string) => [label, f(b), f(a), change(a, b)];
    return [{ kind: "table", title: "Comparativo anual", note: c.partial ? `Período equivalente: 01/01 a ${c.until.split("-").reverse().join("/")} de cada ano, porque ${year} ainda está em andamento.` : "Anos completos.",
      head: ["Indicador", String(year - 1), String(year), "Variação"], rows: [row("Faturamento", c.a.revenue, c.b.revenue, money), row("Despesas", c.a.expenses, c.b.expenses, money), row("Lucro", c.a.result, c.b.result, money), row(countLabel, c.a.count, c.b.count, n => n.toLocaleString("pt-BR")), row("Ticket médio", c.a.ticket, c.b.ticket, money)] }];
  }
  if (key === "historico") {
    const cur = today.slice(0, 7), s = monthlySeries(movements, events, shiftMonth(cur, -11), cur, today), y = yearlySeries(movements, events, today);
    const trend = s.trend === "up" ? "crescimento" : s.trend === "down" ? "redução" : s.trend === "flat" ? "estabilidade" : null;
    const compact = (n: number) => new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 }).format(n);
    return [{ kind: "bars", title: "Evolução do faturamento — últimos 12 meses", note: "Barra clara: mês em andamento. Meses anteriores ao primeiro registro aparecem sem histórico, não como zero.", format: compact, data: s.rows.map(r => ({ label: monthTag(r.month), value: r.known ? r.revenue : null, light: r.partial })) },
      { kind: "text", title: "Leitura do histórico", lines: [s.best ? `Melhor mês: ${monthName(s.best.month)}, com ${money(s.best.revenue)}.` : "Ainda não há mês encerrado com registros.", ...(s.worst && s.closedMonths > 1 ? [`Pior mês: ${monthName(s.worst.month)}, com ${money(s.worst.revenue)}.`] : []), ...(s.closedMonths ? [`Média mensal de ${money(s.average)} em ${s.closedMonths} mês(es) encerrado(s).`] : []), ...(trend ? [`Tendência de ${trend} na comparação entre a primeira e a segunda metade do período.`] : [])] },
      { kind: "table", title: "Faturamento mês a mês", head: ["Mês", "Faturamento", "Despesas", "Lucro", "Variação"], rows: s.rows.filter(r => r.known).map(r => [`${monthName(r.month)}${r.partial ? " (em andamento)" : ""}`, money(r.revenue), money(r.expenses), money(r.result), r.partial || r.change === null ? "-" : `${r.change > 0 ? "+" : ""}${percent(r.change)}`]) },
      { kind: "table", title: "Faturamento por ano", head: ["Ano", "Faturamento", "Despesas", "Lucro", "Variação"], rows: y.rows.map(r => [`${r.year}${r.partial ? " (em andamento)" : ""}`, money(r.revenue), money(r.expenses), money(r.result), r.change === null ? "-" : `${r.change > 0 ? "+" : ""}${percent(r.change)}`]) }];
  }
  if (key === "metas") return [goalSection("Metas e resultados", o.goals.filter(g => g.starts_on <= to && g.ends_on >= from), "Metas com vigência dentro do período do relatório.")];
  return [];
}
