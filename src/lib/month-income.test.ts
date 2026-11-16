import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it } from "vitest";
type Month = { sal: number; salP: number; itens: { rep?: string; valor: number }[] };
const context = vm.createContext({});
vm.runInContext(readFileSync("public/financas/month-income.js", "utf8"), context);
const income = context["ContivaIncome"] as { createMonth: (previous: Month, key: string, kn: (key: string) => number) => Month; setSalary: (months: Record<string, Month>, key: string, person: string, value: number) => boolean };
describe("salários individuais por mês", () => {
  it("não copia salários para um mês anterior ou novo", () => {
    const previous = { sal: 5000, salP: 3000, itens: [] };
    const result = income.createMonth(previous, "2026-10", () => 0);
    expect(result.sal).toBe(0); expect(result.salP).toBe(0);
    expect(previous.sal).toBe(5000); expect(previous.salP).toBe(3000);
  });
  it("alterar salário individual em outubro não altera novembro", () => {
    const months = { "2026-10": { sal: 3000, salP: 0, itens: [] }, "2026-11": { sal: 5000, salP: 0, itens: [] } };
    income.setSalary(months, "2026-10", "sal", 2500);
    expect(months["2026-10"].sal).toBe(2500); expect(months["2026-11"].sal).toBe(5000);
  });
  it("salários do casal variam independentemente por pessoa e mês", () => {
    const months = { "2026-10": { sal: 3000, salP: 2000, itens: [] }, "2026-11": { sal: 5000, salP: 4000, itens: [] } };
    income.setSalary(months, "2026-10", "salP", 1500);
    expect(months["2026-10"].salP).toBe(1500); expect(months["2026-10"].sal).toBe(3000);
    expect(months["2026-11"].salP).toBe(4000); expect(months["2026-11"].sal).toBe(5000);
  });
  it.each(["sal", "salP"])("preserva ambos os meses vizinhos ao alterar %s e restaurar o documento", person => {
    const months = { "2026-10": { sal: 2500, salP: 1500, itens: [] }, "2026-11": { sal: 3000, salP: 2000, itens: [] }, "2026-12": { sal: 4000, salP: 3500, itens: [] } };
    income.setSalary(months, "2026-11", person, 3200);
    const restored = JSON.parse(JSON.stringify(months));
    expect(restored["2026-10"]).toEqual({ sal: 2500, salP: 1500, itens: [] });
    expect(restored["2026-12"]).toEqual({ sal: 4000, salP: 3500, itens: [] });
    expect(restored["2026-11"][person]).toBe(3200);
    expect(restored["2026-11"][person === "sal" ? "salP" : "sal"]).toBe(person === "sal" ? 2000 : 3000);
  });
});