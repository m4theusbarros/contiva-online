import { describe, expect, it } from "vitest";
import { financePlanIncludes, hasFinanceSubscription } from "./plan-access";

describe("existing finance access", () => {
  it("permanent finance access does not need another subscription", () => {
    expect(hasFinanceSubscription("expired", true)).toBe(true);
    expect(hasFinanceSubscription("expired", false)).toBe(false);
  });
  it("Casal already includes Individual", () => {
    expect(financePlanIncludes("casal", "individual")).toBe(true);
    expect(financePlanIncludes("individual", "casal")).toBe(false);
  });
  it("paid finance access does not need a second subscription", () => {
    expect(hasFinanceSubscription("paid", false)).toBe(true);
    expect(hasFinanceSubscription("trial", false)).toBe(false);
  });
});