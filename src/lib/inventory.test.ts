import { describe, expect, it } from "vitest";
import { recipeCost, cmvSummary, stockAttention } from "./inventory";
describe("fichas e CMV", () => {
  it("alerta insumos ativos zerados ou no mínimo, sem marcar estoque suficiente ou inativo",()=>expect(stockAttention([{id:"zero",active:true,stock:0,minimum:0},{id:"low",active:true,stock:2,minimum:5},{id:"equal",active:true,stock:5,minimum:5},{id:"ok",active:true,stock:6,minimum:5},{id:"off",active:false,stock:0,minimum:5}]).map(i=>i.id)).toEqual(["zero","low","equal"]));
  it("divide o custo dos insumos pelo rendimento", () => expect(recipeCost([{quantity: 2, average_cost: 20}, {quantity: 1, average_cost: 10}], 10)).toBe(5));
  it("recusa rendimento zero", () => expect(() => recipeCost([],0)).toThrow());
  it("calcula CMV somente das vendas cobertas por ficha", () => expect(cmvSummary([{covered:true,cost:30,revenue:100},{covered:false,cost:0,revenue:50}])).toEqual({cost:30,revenue:100,percent:30,missing:1}));
});