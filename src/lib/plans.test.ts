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

describe("preços e desconto anual (2 meses grátis)", () => {
  const all = [...PLANS, BUSINESS_PLANS.restaurant, BUSINESS_PLANS.hospitality];
  it("Individual custa R$7,99 por mês ou R$79,90 por ano", () => expect([PLANS[0]?.monthly, PLANS[0]?.yearly]).toEqual([7.99, 79.9]));
  it("Casal custa R$10,99 por mês ou R$109,90 por ano", () => expect([PLANS[1]?.monthly, PLANS[1]?.yearly]).toEqual([10.99, 109.9]));
  it("Restaurante custa R$20,00 por mês ou R$199,90 por ano", () => expect([BUSINESS_PLANS.restaurant.monthly, BUSINESS_PLANS.restaurant.yearly]).toEqual([20, 199.9]));
  it("Hospedagem custa R$25,00 por mês ou R$249,90 por ano", () => expect([BUSINESS_PLANS.hospitality.monthly, BUSINESS_PLANS.hospitality.yearly]).toEqual([25, 249.9]));
  it("preço original anual é o de 12 mensalidades", () => expect(all.map(yearlyFullPrice)).toEqual([95.88, 131.88, 240, 300]));
  it("economia em um ano", () => expect(all.map(yearlySavings)).toEqual([15.98, 21.98, 40.1, 50.1]));
  it("equivalente mensal do anual", () => expect(all.map(yearlyPerMonth)).toEqual([6.66, 9.16, 16.66, 20.83]));
  it("desconto anual de cerca de 16,7%", () => expect(all.map(yearlySavingsPct)).toEqual([16, 16, 16, 16]));
  it("Restaurante não limita equipe", () => expect(BUSINESS_PLANS.restaurant.teamLimit).toBeNull());
  it("Hospedagem não limita equipe", () => expect(BUSINESS_PLANS.hospitality.teamLimit).toBeNull());
  it("Hospedagem não limita quartos", () => expect(BUSINESS_PLANS.hospitality.roomLimit).toBeNull());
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
