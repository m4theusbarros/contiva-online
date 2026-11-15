import { describe, expect, it } from "vitest";
import { BUSINESS_PLANS, PLANS, TRIAL_DAYS, trialDaysLeft, yearlySavings, yearlySavingsPct } from "./plans";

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
});

describe("preços empresariais iniciais", () => {
  it("Restaurante economiza R$119,80 por ano, pelo menos 16%", () => {
    expect(yearlySavings(BUSINESS_PLANS.restaurant)).toBe(119.8);
    expect(yearlySavingsPct(BUSINESS_PLANS.restaurant)).toBe(16);
  });
  it("Hospedagem economiza R$159,80 por ano, pelo menos 16%", () => {
    expect(yearlySavings(BUSINESS_PLANS.hospitality)).toBe(159.8);
    expect(yearlySavingsPct(BUSINESS_PLANS.hospitality)).toBe(16);
  });
  it("Individual economiza R$39,80 e Casal R$59,80 por ano", () => {
    expect(PLANS.map(yearlySavings)).toEqual([39.8, 59.8]);
    expect(PLANS.map(yearlySavingsPct)).toEqual([16, 16]);
  });
  it("Restaurante custa R$59,90 por mês", () => expect(BUSINESS_PLANS.restaurant.monthly).toBe(59.9));
  it("Restaurante custa R$599 por ano", () => expect(BUSINESS_PLANS.restaurant.yearly).toBe(599));
  it("Hospedagem custa R$79,90 por mês", () => expect(BUSINESS_PLANS.hospitality.monthly).toBe(79.9));
  it("Hospedagem custa R$799 por ano", () => expect(BUSINESS_PLANS.hospitality.yearly).toBe(799));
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
