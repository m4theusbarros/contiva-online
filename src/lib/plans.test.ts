import { describe, expect, it } from "vitest";
import { PLANS, TRIAL_DAYS, trialDaysLeft, yearlySavingsPct } from "./plans";

describe("planos Contiva", () => {
  it("teste grátis dura 7 dias", () => {
    expect(TRIAL_DAYS).toBe(7);
  });

  it("oferece plano Individual e Casal", () => {
    expect(PLANS.map((p) => p.id)).toEqual(["individual", "casal"]);
  });

  it("anual sai mais barato que 12 meses no mensal", () => {
    for (const p of PLANS) expect(p.yearly).toBeLessThan(p.monthly * 12);
    expect(yearlySavingsPct(PLANS[0]!)).toBe(17);
  });

  it("conta os dias restantes do teste", () => {
    const now = new Date("2026-11-14T12:00:00Z");
    expect(trialDaysLeft(new Date(now.getTime() + 7 * 86_400_000), now)).toBe(7);
    expect(trialDaysLeft(new Date(now.getTime() + 1000), now)).toBe(1);
    expect(trialDaysLeft(new Date(now.getTime() - 1000), now)).toBe(0);
  });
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
