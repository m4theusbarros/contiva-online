import { describe, it, expect } from "vitest";
import { restaurantPermissions, orderTotal, salesSummary, validWeight, weightTotal, canEditRestaurantOrder, canRemoveClosedOrder } from "./restaurant";
describe("venda por peso", () => {
  it("calcula o total pelo preço por kg e peso líquido decimal", () => {
    expect(weightTotal(60, 0.45)).toBe(27);
    expect(weightTotal(80, 0.45)).toBe(36);
  });
  it("arredonda o total de cada prato em centavos", () => expect(weightTotal(59.99, 0.333)).toBe(19.98));
  it("aceita kg com precisão de gramas e recusa pesos inválidos", () => {
    expect(validWeight(0.001)).toBe(true);
    expect(validWeight(0.45)).toBe(true);
    for (const weight of [0, -1, 1000, NaN, Infinity, 0.0001]) expect(validWeight(weight)).toBe(false);
  });
  it("soma uma venda por peso com vendas por unidade sem perder centavos", () => expect(orderTotal([{ quantity: 1, unit_price: weightTotal(60, 0.45) }, { quantity: 2, unit_price: 5 }])).toBe(37));
});
describe("permissões do Restaurante", () => {
  it("dono e gerente corrigem pedidos servidos, operador não", () => {
    expect(canEditRestaurantOrder("owner", "served")).toBe(true);
    expect(canEditRestaurantOrder("manager", "served")).toBe(true);
    for (const role of ["operator", "finance", "viewer", null]) expect(canEditRestaurantOrder(role, "served")).toBe(false);
  });
  it("dono e gerente corrigem pedidos fechados, sem liberar outros perfis", () => {
    expect(canEditRestaurantOrder("owner", "closed")).toBe(true);
    expect(canEditRestaurantOrder("manager", "closed")).toBe(true);
    for (const role of ["operator", "finance", "viewer", null]) expect(canEditRestaurantOrder(role, "closed")).toBe(false);
  });
  it("pedidos cancelados não permitem editar", () => {
    expect(canEditRestaurantOrder("owner", "cancelled")).toBe(false);
  });
  it("dono e gerente gerenciam cardápio, mesas e pedidos", () => {
    for (const role of ["owner", "manager"]) expect(restaurantPermissions(role)).toEqual({ manage: true, operate: true, close: true });
  });
  it("operação altera pedidos, mas não cadastros nem fechamento", () => expect(restaurantPermissions("operator")).toEqual({ manage: false, operate: true, close: false }));
  it("financeiro fecha pedidos, sem editar cardápio ou operação", () => expect(restaurantPermissions("finance")).toEqual({ manage: false, operate: false, close: true }));
  it("leitura e não membros não têm comandos de escrita", () => {
    for (const role of ["viewer", null, undefined]) expect(restaurantPermissions(role)).toEqual({ manage: false, operate: false, close: false });
  });
  it("calcula o total com preços registrados e centavos", () => expect(orderTotal([{ quantity: 3, unit_price: 19.9 }, { quantity: 2, unit_price: 0.1 }])).toBe(59.9));
});
describe("resumo de vendas", () => {
 it("inclui venda fechada às 22h51 do Brasil no dia 8, não no dia UTC 9", () => {
  const s = salesSummary([{id:"night",status:"closed",created_at:"2026-12-09T01:40:00Z",closed_at:"2026-12-09T01:51:00Z",table_id:null}], [{order_id:"night",name:"Prato",quantity:1,unit_price:27}], "2026-12-08", "2026-12-08");
  expect(s.orders).toBe(1); expect(s.revenue).toBe(27);
 });
 it("conta só pedidos fechados no período pelo dia do fechamento", () => {
  const summary=salesSummary([{id:"1",status:"closed",created_at:"2026-10-31",closed_at:"2026-11-01",table_id:"mesa"},{id:"2",status:"open",created_at:"2026-11-01",table_id:null}], [{order_id:"1",name:"Prato",quantity:2,unit_price:25},{order_id:"2",name:"Prato",quantity:9,unit_price:25}], "2026-11-01","2026-11-01");
  expect(summary.revenue).toBe(50);expect(summary.orders).toBe(1);expect(summary.ticket).toBe(50);expect(summary.channels[0]?.total).toBe(50);expect(summary.channels[1]?.total).toBe(0);
 });
 it("classifica a curva ABC por participação no faturamento",()=>{
  const s=salesSummary([{id:"1",status:"closed",created_at:"2026-11-01",table_id:null}], [{order_id:"1",name:"A",quantity:1,unit_price:80},{order_id:"1",name:"B",quantity:1,unit_price:15},{order_id:"1",name:"C",quantity:1,unit_price:5}],"2026-11-01","2026-11-01");
  expect(s.ranking.map(r=>r.abc)).toEqual(["A","B","C"]);expect(s.ranking[0]?.share).toBe(80);
 });
});
describe("exclusão de pedido fechado", () => {
  it("só dono ou gerente excluem, e apenas pedidos fechados", () => {
    expect(canRemoveClosedOrder("owner", "closed")).toBe(true);
    expect(canRemoveClosedOrder("manager", "closed")).toBe(true);
    for (const role of ["operator", "finance", "viewer", null]) expect(canRemoveClosedOrder(role, "closed")).toBe(false);
    for (const status of ["open", "preparing", "ready", "served", "cancelled"]) expect(canRemoveClosedOrder("owner", status)).toBe(false);
  });
});