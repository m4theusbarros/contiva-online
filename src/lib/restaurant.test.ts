import { describe, it, expect } from "vitest";
import { restaurantPermissions, orderTotal, salesSummary } from "./restaurant";
describe("permissões do Restaurante", () => {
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
 it("conta só pedidos fechados no período pelo dia do fechamento", () => {
  const summary=salesSummary([{id:"1",status:"closed",created_at:"2026-10-31",closed_at:"2026-11-01",table_id:"mesa"},{id:"2",status:"open",created_at:"2026-11-01",table_id:null}], [{order_id:"1",name:"Prato",quantity:2,unit_price:25},{order_id:"2",name:"Prato",quantity:9,unit_price:25}], "2026-11-01","2026-11-01");
  expect(summary.revenue).toBe(50);expect(summary.orders).toBe(1);expect(summary.ticket).toBe(50);expect(summary.channels[0]?.total).toBe(50);expect(summary.channels[1]?.total).toBe(0);
 });
 it("classifica a curva ABC por participação no faturamento",()=>{
  const s=salesSummary([{id:"1",status:"closed",created_at:"2026-11-01",table_id:null}], [{order_id:"1",name:"A",quantity:1,unit_price:80},{order_id:"1",name:"B",quantity:1,unit_price:15},{order_id:"1",name:"C",quantity:1,unit_price:5}],"2026-11-01","2026-11-01");
  expect(s.ranking.map(r=>r.abc)).toEqual(["A","B","C"]);expect(s.ranking[0]?.share).toBe(80);
 });
});