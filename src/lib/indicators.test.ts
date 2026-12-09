import { describe, expect, it } from "vitest";
import type { CashMovement } from "./business-cashflow";
import { monthComparison, monthlySeries, yearComparison, yearlySeries } from "./business-trends";
import { valueChange } from "./business-dashboard";
import { goalProgress } from "./goals";
import { minimumPrice, priceAnalysis, priceFromMargin, priceFromMarkup, priceSuggestion } from "./pricing";
import { classifyProducts, cmvByMonth, cmvPeriod, serviceTimes } from "./restaurant-insights";
import { lodgingByMonth, lodgingYearComparison } from "./hosp-performance";

const mv = (date: string, amount: number, direction: "in" | "out" = "in", state: "actual" | "pending" = "actual"): CashMovement => ({ id: `${date}-${amount}-${direction}`, date, amount, direction, state, description: "", source: "Contas" });

describe("comparativos mensais e anuais", () => {
  it("R$ 15.000 → R$ 18.000 é crescimento de 20%", () => {
    const r = monthComparison([mv("2026-10-10", 15000), mv("2026-11-10", 18000), mv("2026-11-12", 3000, "out")], [], "2026-11", "2026-12-08");
    expect(r.previous.revenue).toBe(15000); expect(r.current.revenue).toBe(18000); expect(r.current.result).toBe(15000);
    expect(valueChange(r.current.revenue, r.previous.revenue)).toEqual({ delta: 3000, percent: 20 });
  });
  it("meses anteriores ao primeiro registro ficam sem histórico, não zerados; mês atual é parcial", () => {
    const s = monthlySeries([mv("2026-09-05", 100), mv("2026-11-05", 300), mv("2026-12-02", 50), mv("2026-12-20", 999, "in", "pending")], [], "2026-07", "2026-12", "2026-12-08");
    expect(s.rows.map(r => r.known)).toEqual([false, false, true, true, true, true]);
    expect(s.rows[3]).toMatchObject({ month: "2026-10", revenue: 0, known: true, change: -100 });
    expect(s.rows[5]).toMatchObject({ partial: true, revenue: 50 });
    expect(s.best?.month).toBe("2026-11"); expect(s.worst?.month).toBe("2026-10");
    expect(s.average).toBeCloseTo(133.33, 2); expect(s.closedMonths).toBe(3);
  });
  it("ano em andamento é comparado com o mesmo período do ano anterior", () => {
    const data = [mv("2025-03-01", 1000), mv("2025-12-20", 5000), mv("2026-03-01", 1500)];
    const r = yearComparison(data, [], 2026, 2025, "2026-12-08");
    expect(r.partial).toBe(true); expect(r.a.revenue).toBe(1500); expect(r.b.revenue).toBe(1000);
    const y = yearlySeries(data, [], "2026-12-08");
    expect(y.rows.map(x => [x.year, x.revenue, x.partial, x.change])).toEqual([[2025, 6000, false, null], [2026, 1500, true, 50]]);
    expect(yearComparison(data, [], 2025, 2024, "2026-12-08").partial).toBe(false);
  });
  it("conta vendas e ticket médio pelos eventos", () => {
    const r = monthComparison([], [{ date: "2026-11-03", amount: 40 }, { date: "2026-11-04", amount: 60 }], "2026-11", "2026-12-08");
    expect(r.current.count).toBe(2); expect(r.current.ticket).toBe(50);
  });
});

describe("metas", () => {
  const goal = { metric: "revenue" as const, target: 30000, starts_on: "2026-12-01", ends_on: "2026-12-31" };
  it("mostra percentual, restante, projeção e quanto falta por dia", () => {
    const p = goalProgress(goal, 8000, "2026-12-08");
    expect(p.status).toBe("running"); expect(p.percent).toBe(26.7); expect(p.remaining).toBe(22000);
    expect(p.projection).toBe(31000); expect(p.projectedToReach).toBe(true);
    expect(p.remainingDays).toBe(24); expect(p.perDay).toBeCloseTo(916.67, 2);
  });
  it("classifica atingida, não atingida e ainda não iniciada", () => {
    expect(goalProgress(goal, 30000, "2026-12-08").status).toBe("reached");
    expect(goalProgress(goal, 29999.99, "2027-01-01").status).toBe("missed");
    expect(goalProgress(goal, 0, "2026-11-30").status).toBe("scheduled");
  });
  it("teto de despesas: passar do valor reprova, terminar abaixo aprova", () => {
    const g = { ...goal, metric: "expenses" as const, target: 5000 };
    expect(goalProgress(g, 5200, "2026-12-08").status).toBe("missed");
    expect(goalProgress(g, 1000, "2026-12-08")).toMatchObject({ status: "running", remaining: 4000, perDay: null });
    expect(goalProgress(g, 4800, "2027-01-02").status).toBe("reached");
  });
  it("indicadores de taxa não são projetados por dias", () => {
    expect(goalProgress({ ...goal, metric: "occupancy", target: 70 }, 55, "2026-12-08")).toMatchObject({ projection: 55, perDay: null, percent: 78.6 });
  });
});

describe("precificação", () => {
  it("diferencia margem (sobre o preço) de markup (sobre o custo)", () => {
    expect(priceFromMargin(10, 50)).toBe(20);
    expect(priceFromMarkup(10, 50)).toBe(15);
    expect(priceAnalysis(20, 10)).toMatchObject({ profit: 10, marginPercent: 50, markupPercent: 100 });
  });
  it("considera despesas operacionais como percentual do preço", () => {
    expect(priceFromMargin(10, 30, 10)).toBe(16.67);
    expect(minimumPrice(10, 10)).toBe(11.11);
    expect(priceAnalysis(20, 10, 10)).toMatchObject({ operating: 2, profit: 8, marginPercent: 40 });
    expect(priceFromMargin(10, 60, 40)).toBeNull();
  });
  it("sugere sem alterar: compara recomendado com o preço atual", () => {
    const s = priceSuggestion({ cost: 7.5, currentPrice: 30, mode: "margin", value: 60, operatingPercent: 15 });
    expect(s.recommended).toBe(30); expect(s.difference).toBe(0); expect(s.minimum).toBe(8.82); expect(s.result?.profit).toBe(18);
    expect(priceSuggestion({ cost: 7.5, currentPrice: 30, mode: "manual", value: 25, operatingPercent: 0 }).difference).toBe(-5);
  });
});

describe("indicadores do restaurante", () => {
  it("tempo médio de atendimento e preparo, pedidos atrasados", () => {
    const o = (created: string, extra: Partial<Parameters<typeof serviceTimes>[0][number]>) => ({ status: "closed", created_at: created, closed_at: null, preparing_at: null, ready_at: null, served_at: null, ...extra });
    const r = serviceTimes([
      o("2026-12-08T12:00:00Z", { preparing_at: "2026-12-08T12:05:00Z", ready_at: "2026-12-08T12:25:00Z", served_at: "2026-12-08T12:30:00Z" }),
      o("2026-12-08T13:00:00Z", { preparing_at: "2026-12-08T13:00:00Z", ready_at: "2026-12-08T13:10:00Z", closed_at: "2026-12-08T13:50:00Z" }),
      o("2026-12-08T13:00:00Z", { status: "cancelled" }),
      o("2026-12-08T13:10:00Z", { status: "preparing" }), o("2026-12-08T13:55:00Z", { status: "open" }),
    ], "2026-12-08", "2026-12-08", "2026-12-08T14:00:00Z", 30);
    expect(r).toMatchObject({ service: 40, serviceCount: 2, preparation: 15, preparationCount: 2, active: 2, late: 1, orders: 4 });
  });
  it("CMV mensal usa só custos registrados e separa vendas sem custo", () => {
    const costs = [{ at: "2026-11-03T10:00:00Z", covered: true, cost: 8, revenue: 60 }, { at: "2026-11-09T10:00:00Z", covered: false, cost: 0, revenue: 40 }, { at: "2026-12-01T10:00:00Z", covered: true, cost: 30, revenue: 100 }];
    expect(cmvByMonth(costs)).toEqual([{ month: "2026-11", cost: 8, revenue: 60, uncoveredRevenue: 40, missing: 1, percent: 13.3 }, { month: "2026-12", cost: 30, revenue: 100, uncoveredRevenue: 0, missing: 0, percent: 30 }]);
    expect(cmvPeriod(costs, "2026-11-01", "2026-11-30")).toMatchObject({ cost: 8, coveredRevenue: 60, revenue: 100, missing: 1, percent: 13.3, percentOfAll: 8 });
  });
  it("classifica produtos automaticamente", () => {
    const p = (name: string, quantity: number, revenue: number, margin: number | null) => ({ id: name, name, quantity, revenue, margin, marginPercent: margin === null ? null : margin / revenue * 100 });
    const c = classifyProducts([p("Burger", 100, 3000, 600), p("Suco", 80, 800, 640), p("Salada", 5, 100, 70), p("Prato", 30, 1500, 900), p("Sem custo", 2, 20, null)]);
    expect(c.bestSellers[0]?.name).toBe("Burger"); expect(c.mostProfitable[0]?.name).toBe("Prato");
    expect(c.highestMargin[0]?.name).toBe("Suco"); expect(c.lowestMargin[0]?.name).toBe("Burger");
    expect(c.highSalesLowProfit.map(x => x.name)).toEqual(["Burger"]);
    expect(c.lowPerformance.map(x => x.name)).toEqual(["Sem custo", "Salada"]);
  });
});

describe("indicadores da hospedagem por mês", () => {
  const res = [{ room_id: "a", check_in: "2026-11-10", check_out: "2026-11-15", daily_rate: 200, discount: 0, fees: 0, status: "checked_out" }, { room_id: "a", check_in: "2026-12-20", check_out: "2026-12-22", daily_rate: 300, discount: 0, fees: 0, status: "booked" }, { room_id: "b", check_in: "2026-12-01", check_out: "2026-12-05", daily_rate: 100, discount: 0, fees: 0, status: "cancelled" }];
  it("ocupação, diária média e RevPAR por mês, com previsão pelas reservas", () => {
    const rows = lodgingByMonth(res, 2, "2026-10", "2026-12", "2026-12-08");
    expect(rows[0]).toMatchObject({ known: false, nightsSold: 0 });
    expect(rows[1]).toMatchObject({ known: true, nightsSold: 5, available: 60, adr: 200, revpar: 16.67 });
    expect(rows[2]).toMatchObject({ partial: true, nightsSold: 2, available: 62, adr: 300 });
  });
  it("compara anos pelo mesmo período", () => {
    const r = lodgingYearComparison(res, 2, 2026, 2025, "2026-12-08");
    expect(r.partial).toBe(true); expect(r.a.nightsSold).toBe(5); expect(r.b.nightsSold).toBe(0);
  });
});

describe("relatório em PDF", () => {
  it("monta o conteúdo com valores em reais no padrão brasileiro e gera o arquivo paginado", async () => {
    const { commonSections, goalsReport } = await import("./report-content");
    const { buildReportPdf, pdfText } = await import("./report-pdf");
    const data = [mv("2026-10-10", 15000), mv("2026-11-10", 18000), mv("2026-11-12", 3000, "out")];
    const o = { movements: data, events: [{ date: "2026-11-10", amount: 18000 }], countLabel: "Pedidos fechados", from: "2026-11-01", to: "2026-11-30", today: "2026-12-08", goals: [] };
    const summary = commonSections("resumo", o)[0];
    expect(summary?.kind === "cards" && summary.items.slice(0, 3).map(i => pdfText(i.value))).toEqual(["R$ 18.000,00", "R$ 3.000,00", "R$ 15.000,00"]);
    const monthly = commonSections("mensal", o)[0];
    expect(monthly?.kind === "table" && monthly.rows[0]?.map(pdfText)).toEqual(["Faturamento", "R$ 15.000,00", "R$ 18.000,00", "+20%"]);
    const goals = goalsReport([{ name: "Meta", metric: "revenue", target: 30000, period: "monthly", starts_on: "2026-11-01", ends_on: "2026-11-30", actual: 18000, percent: 60, status: "missed", remaining: 12000, projection: 18000, perDay: null }], "monthly");
    const sections = [...["resumo", "financeiro", "mensal", "anual", "historico", "metas"].flatMap(k => commonSections(k, o)), ...goals];
    const doc = buildReportPdf({ company: "Restaurante Açaí & Cia", service: "Restaurante", title: "Relatório gerencial", period: "01/11/2026 a 30/11/2026", generatedAt: new Date("2026-12-08T12:00:00Z"), sections });
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(2);
    expect(doc.output("arraybuffer").byteLength).toBeGreaterThan(5000);
  });
});
