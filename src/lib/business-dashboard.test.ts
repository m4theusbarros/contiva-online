import { describe, expect, it } from "vitest";
import { financialDashboard, monthWindow, valueChange } from "./business-dashboard";
import type { CashMovement } from "./business-cashflow";
import { restaurantSales } from "./business-cashflow";

const movement = (id: string, date: string, amount: number, direction: "in" | "out" = "in", state: "actual" | "pending" = "actual"): CashMovement => ({ id, date, amount, direction, state, description: id, source: "Contas" });
describe("painel financeiro mensal", () => {
  it("pedido fechado à noite aparece no dia brasileiro, sem copiar lançamentos", () => {
    const sales = restaurantSales([{ id: "night", status: "closed", created_at: "2026-12-09T01:40:00Z", closed_at: "2026-12-09T01:51:00Z" }], [{ order_id: "night", quantity: 1, unit_price: 27 }]);
    const d = financialDashboard(sales, "2026-12", "2026-12-08");
    expect(d.current.incoming).toBe(27);
    expect(d.rows).toHaveLength(1);
    expect(d.days.find(day => day.date === "2026-12-08")?.incoming).toBe(27);
  });
  it("separa realizado de pendente e compara o mês atual até o mesmo dia", () => {
    const result = financialDashboard([
      movement("recebido", "2026-11-02", 120), movement("pago", "2026-11-03", 35.5, "out"),
      movement("pendente", "2026-11-25", 80, "out", "pending"), movement("anterior", "2026-10-02", 100),
      movement("fora da comparação", "2026-10-25", 900), movement("futuro", "2026-11-25", 700),
    ], "2026-11", "2026-11-22");
    expect(result.current).toEqual({ incoming: 120, outgoing: 35.5, net: 84.5 });
    expect(result.previous.incoming).toBe(100);
    expect(result.planned.outgoing).toBe(80);
    expect(result.days).toHaveLength(22);
  });
  it("compara meses históricos completos e atravessa o ano", () => {
    expect(monthWindow("2026-01", "2026-11-22")).toEqual({ start: "2026-01-01", end: "2026-01-31", cutoff: "2026-01-31", previousStart: "2025-12-01", previousCutoff: "2025-12-31", partial: false });
  });
  it("limita o dia de comparação ao último dia do mês anterior", () => {
    expect(monthWindow("2024-03", "2024-03-30").previousCutoff).toBe("2024-02-29");
  });
  it("mantém centavos no gráfico acumulado e mostra dias sem movimentos", () => {
    const result = financialDashboard([movement("a", "2026-11-01", 0.1), movement("b", "2026-11-02", 0.2)], "2026-11", "2026-11-03");
    expect(result.days.map(d => d.cumulative)).toEqual([0.1, 0.3, 0.3]);
    expect(result.days[2]?.incoming).toBe(0);
  });
  it("não inventa percentual com base zero e trata resultado anterior negativo", () => {
    expect(valueChange(100, 0)).toEqual({ delta: 100, percent: null });
    expect(valueChange(50, -100)).toEqual({ delta: 150, percent: 150 });
    expect(valueChange(120, 100)).toEqual({ delta: 20, percent: 20 });
  });
  it("retorna totais zerados sem dados", () => {
    const result = financialDashboard([], "2026-02", "2026-11-22");
    expect(result.current.net).toBe(0);
    expect(result.previous.net).toBe(0);
    expect(result.days).toHaveLength(28);
  });
});