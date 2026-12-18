import { describe, expect, it } from "vitest";
import { acceptanceSchema, signupAcceptance } from "./terms-acceptance";

describe("explicit terms acceptance", () => {
  for (const service of ["finance", "restaurant", "hospitality"]) {
    it(`records explicit ${service} signup for current version`, () => {
      expect(signupAcceptance(service, true)).toEqual({ terms_accepted: true, terms_version: "2026-11-16", terms_service: service });
    });
  }
  it("rejects unchecked acceptance", () => { expect(() => signupAcceptance("finance", false)).toThrow(); });
  it("rejects stale versions", () => { expect(acceptanceSchema.safeParse({ service: "finance", version: "2025-01-01", accepted: true }).success).toBe(false); });
  it("records account signup without choosing or starting a service", () => { expect(signupAcceptance(undefined, true)).toEqual({ terms_accepted: true, terms_version: "2026-11-16", terms_service: "account" }); });
  it("rejects an invented service", () => { expect(() => signupAcceptance("other", true)).toThrow(); });
});