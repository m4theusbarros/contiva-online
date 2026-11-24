import { describe, expect, it } from "vitest";
import { productPerformance, purchaseSummary, restaurantCostVisible, type SalesItem, type SalesOrder, type Purchase } from "./restaurant-performance";
const orders: SalesOrder[] = [{ id: "closed", status: "closed", created_at: "2026-10-01", closed_at: "2026-11-02" }, { id: "cancelled", status: "cancelled", created_at: "2026-11-02", closed_at: null }];
const item = (id: string, menu: string, name: string, quantity = 2, unit_price = 30): SalesItem => ({ id, menu_item_id: menu, name, quantity, unit_price, order_id: "closed" });
describe("Etapa 4 Restaurante", () => {
  it("calcula vendas por produto e ticket pela data de fechamento, excluindo cancelados", () => {
    const r = productPerformance(orders, [item("a", "p", "Prato"), { ...item("b", "p", "Prato"), order_id: "cancelled" }], [], "2026-11-01", "2026-11-30");
    expect(r.revenue).toBe(60); expect(r.ticket).toBe(60); expect(r.quantity).toBe(2); expect(r.products).toHaveLength(1);
  });
  it("não une produtos distintos com o mesmo nome", () => {
    expect(productPerformance(orders, [item("a", "p1", "Prato"), item("b", "p2", "Prato")], [], "2026-11-01", "2026-11-30").products).toHaveLength(2);
  });
  it("calcula custo e margem somente pelos custos preservados da venda", () => {
    const r = productPerformance(orders, [item("a", "p", "Prato")], [{ order_item_id: "a", covered: true, cost: 20, revenue: 60 }], "2026-11-01", "2026-11-30");
    expect(r.cost).toBe(20); expect(r.margin).toBe(40); expect(r.marginPercent).toBeCloseTo(66.66667); expect(r.products[0]?.margin).toBe(40);
  });
  it("não trata custo ausente como zero nem promete margem completa com cobertura parcial", () => {
    const r = productPerformance(orders, [item("a", "p", "Prato"), item("b", "p", "Prato")], [{ order_item_id: "a", covered: true, cost: 20, revenue: 60 }], "2026-11-01", "2026-11-30");
    expect(r.coveredQuantity).toBe(2); expect(r.quantity).toBe(4); expect(r.coveredRevenue).toBe(60); expect(r.products[0]?.margin).toBeNull(); expect(r.products[0]?.complete).toBe(false);
  });
  it("aceita margem negativa e não divide por receita zero", () => {
    const r = productPerformance(orders, [item("a", "p", "Prato", 1, 0)], [{ order_item_id: "a", covered: true, cost: 5, revenue: 0 }], "2026-11-01", "2026-11-30");
    expect(r.margin).toBe(-5); expect(r.marginPercent).toBeNull();
  });
  it("totaliza somente compras originais com período, fornecedor e centavos", () => {
    const purchase: Purchase = { id: "a", at: "2026-11-02", kind: "purchase", ingredient_id: "rice", supplier_id: "supplier", quantity: 2.5, unit_cost: 7.99, notes: "" };
    const r = purchaseSummary([purchase, { ...purchase, id: "waste", kind: "waste" }, { ...purchase, id: "outside", at: "2026-10-01" }], "2026-11-01", "2026-11-30", "supplier");
    expect(r.rows.map(m => m.id)).toEqual(["a"]); expect(r.total).toBe(19.98); expect(r.suppliers).toBe(1);
  });
  it("mantém a visibilidade de custos dos papéis financeiros e de leitura existentes", () => {
    expect(["owner", "manager", "finance", "viewer"].map(restaurantCostVisible)).toEqual([true, true, true, true]);
    expect(restaurantCostVisible("operator")).toBe(false); expect(restaurantCostVisible(null)).toBe(false);
  });
});