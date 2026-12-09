import { describe, expect, it } from "vitest";
import { accessStatus, readServiceState } from "./admin";

const now = new Date("2026-12-09T00:00:00Z");
describe("situação de acesso no admin", () => {
  it("liberação do administrador prevalece", () => {
    expect(accessStatus({ permanent: true, trialEndsAt: "2026-01-01T00:00:00Z", subscription: null }, now)).toBe("liberado");
  });
  it("assinatura ativa aparece como pagando", () => {
    expect(accessStatus({ permanent: false, trialEndsAt: null, subscription: "casal_plan" }, now)).toBe("pagando");
  });
  it("teste dentro do prazo e vencido", () => {
    expect(accessStatus({ permanent: false, trialEndsAt: "2026-12-10T00:00:00Z", subscription: null }, now)).toBe("teste");
    expect(accessStatus({ permanent: false, trialEndsAt: "2026-12-08T00:00:00Z", subscription: null }, now)).toBe("vencido");
  });
  it("sem registro não tem acesso", () => {
    expect(accessStatus(readServiceState(null), now)).toBe("sem_acesso");
  });
});
