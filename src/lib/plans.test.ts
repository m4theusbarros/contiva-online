import { describe, expect, it } from "vitest";
import { BUSINESS_PLANS, PLANS, TRIAL_DAYS, trialDaysLeft, yearlyFullPrice, yearlyPerMonth, yearlySavings, yearlySavingsPct } from "./plans";

describe("planos Contiva", () => {
  it("teste grátis dura 7 dias", () => {
    expect(TRIAL_DAYS).toBe(7);
  });
  it("Restaurante oferece 7 dias grátis", () => expect(BUSINESS_PLANS.restaurant.trialDays).toBe(7));
  it("Hospedagem oferece 7 dias grátis", () => expect(BUSINESS_PLANS.hospitality.trialDays).toBe(7));
  it("Individual oferece 7 dias grátis", () => expect(PLANS.find(p => p.id === "individual")?.trialDays).toBe(7));
  it("Casal oferece 7 dias grátis", () => expect(PLANS.find(p => p.id === "casal")?.trialDays).toBe(7));

  it("oferece plano Individual e Casal", () => {
    expect(PLANS.map((p) => p.id)).toEqual(["individual", "casal"]);
  });

  it("anual sai mais barato que 12 meses no mensal", () => {
    for (const p of PLANS) expect(p.yearly).toBeLessThan(p.monthly * 12);
    const individual = PLANS.find(p => p.id === "individual");
    expect(individual).toBeDefined();
    if (individual) expect(yearlySavingsPct(individual)).toBe(16);
  });

  it("conta os dias restantes do teste", () => {
    const now = new Date("2026-11-14T12:00:00Z");
    expect(trialDaysLeft(new Date(now.getTime() + 7 * 86_400_000), now)).toBe(7);
    expect(trialDaysLeft(new Date(now.getTime() + 1000), now)).toBe(1);
    expect(trialDaysLeft(new Date(now.getTime() - 1000), now)).toBe(0);
  });
  it("o prazo termina exatamente na data de vencimento", () => {
    const end = new Date("2026-12-18T22:13:00Z");
    expect(trialDaysLeft(end, new Date("2026-12-18T22:12:59Z"))).toBe(1);
    expect(trialDaysLeft(end, end)).toBe(0);
  });
  it("atualiza sete, dois e um dias restantes sem reiniciar o teste", () => {
    const end = "2026-12-18T22:13:00Z";
    expect(trialDaysLeft(end, new Date("2026-12-11T22:13:00Z"))).toBe(7);
    expect(trialDaysLeft(end, new Date("2026-12-16T22:13:00Z"))).toBe(2);
    expect(trialDaysLeft(end, new Date("2026-12-17T22:13:00Z"))).toBe(1);
  });
  it("não exibe prazo inválido como dias disponíveis", () => {
    expect(trialDaysLeft("invalid")).toBe(0);
  });
});

describe("preços de 23/12 e anual de dez meses", () => {
 const all = [...PLANS, BUSINESS_PLANS.restaurant, BUSINESS_PLANS.hospitality, BUSINESS_PLANS.barbershop];
 it("Individual: 8,99 e 89,90",()=>expect([PLANS[0]?.monthly,PLANS[0]?.yearly]).toEqual([8.99,89.9]));
 it("Casal: 12,99 e 129,90",()=>expect([PLANS[1]?.monthly,PLANS[1]?.yearly]).toEqual([12.99,129.9]));
 it("Restaurante: 39,99 e 399,90",()=>expect([BUSINESS_PLANS.restaurant.monthly,BUSINESS_PLANS.restaurant.yearly]).toEqual([39.99,399.9]));
 it("Hospedagem: 45,99 e 459,90",()=>expect([BUSINESS_PLANS.hospitality.monthly,BUSINESS_PLANS.hospitality.yearly]).toEqual([45.99,459.9]));
 it("Barbearia: 29,99 e 299,90",()=>expect([BUSINESS_PLANS.barbershop.monthly,BUSINESS_PLANS.barbershop.yearly]).toEqual([29.99,299.9]));
 it("todos os anuais custam dez mensalidades",()=>expect(all.map(p=>Math.round(p.monthly*100)*10)).toEqual(all.map(p=>Math.round(p.yearly*100))));
 it("preço cheio anual são doze mensalidades",()=>expect(all.map(yearlyFullPrice)).toEqual([107.88,155.88,479.88,551.88,359.88]));
 it("economiza duas mensalidades",()=>expect(all.map(yearlySavings)).toEqual([17.98,25.98,79.98,91.98,59.98]));
 it("equivalente do anual",()=>expect(all.map(yearlyPerMonth)).toEqual([7.49,10.83,33.33,38.33,24.99]));
 it("desconto de cerca de 16,7%",()=>expect(all.map(yearlySavingsPct)).toEqual([16,16,16,16,16]));
 it("equipe sem limite",()=>expect(Object.values(BUSINESS_PLANS).map(p=>p.teamLimit)).toEqual([null,null,null]));
 it("quartos sem limite",()=>expect(BUSINESS_PLANS.hospitality.roomLimit).toBeNull());
 it("Barbearia tem sete dias grátis",()=>expect(BUSINESS_PLANS.barbershop.trialDays).toBe(7));
});

import { PRICE_IDS as _P } from "./plans";
describe("checkout price ids", () => {
  it("maps each plan and billing to its catalog price", () => {
    expect(_P).toEqual({
      individual: { mensal: "individual_monthly", anual: "individual_yearly" },
      casal: { mensal: "casal_monthly", anual: "casal_yearly" },
    });
  });
});
