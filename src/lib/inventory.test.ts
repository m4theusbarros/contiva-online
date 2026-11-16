import { describe, expect, it } from "vitest";
import { recipeCost, cmvSummary } from "./inventory";
describe("fichas e CMV", () => {
  it("divide o custo dos insumos pelo rendimento", () => expect(recipeCost([{quantity: 2, average_cost: 20}, {quantity: 1, average_cost: 10}], 10)).toBe(5));
  it("recusa rendimento zero", () => expect(() => recipeCost([],0)).toThrow());
  it("calcula CMV somente das vendas cobertas por ficha", () => expect(cmvSummary([{covered:true,cost:30,revenue:100},{covered:false,cost:0,revenue:50}])).toEqual({cost:30,revenue:100,percent:30,missing:1}));
});