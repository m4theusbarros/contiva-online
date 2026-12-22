import { describe, expect, it } from "vitest";
import { leaveFinance } from "./finance-navigation";

describe("finance exits", () => {
  it("saves before opening the shared account", async () => {
    const steps: string[] = [];
    await leaveFinance(async () => { steps.push("saved"); }, async () => { steps.push("account"); });
    expect(steps).toEqual(["saved", "account"]);
  });
  it("keeps the page open when saving is rejected", async () => {
    let left = false;
    await expect(leaveFinance(async () => { throw new Error("conflict"); }, async () => { left = true; })).rejects.toThrow("conflict");
    expect(left).toBe(false);
  });
});
