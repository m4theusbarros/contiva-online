import { describe, it, expect } from "vitest";
import { csv, splitBill } from "./exports";
describe("contas e exportação", () => {
  it("divide 100 reais por 3 sem perder centavos", () => { expect(splitBill(100, 3)).toEqual([33.34, 33.33, 33.33]); });
  it("não divide por zero", () => { expect(() => splitBill(100, 0)).toThrow(); });
  it("neutraliza fórmulas em dados exportados", () => { expect(csv([["=1+1", 'a"b']])).toBe('\uFEFF"\'=1+1";"a""b"'); });
});