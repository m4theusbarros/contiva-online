import { describe, expect, it } from "vitest";
import { assertSubscriptionIdentity, creationDecision, subscriptionEvent } from "./payment-event";

const event = () => ({ id: "sub_synthetic123", customerId: "ctm_synthetic123", status: "active", items: [{ price: { importMeta: { externalId: "casal_monthly" } }, product: { importMeta: { externalId: "casal_plan" } } }], currentBillingPeriod: { startsAt: "2026-11-15T00:00:00Z", endsAt: "2026-12-15T00:00:00Z" } });
describe("validação de eventos de assinatura", () => {
  it("replay da criação não atualiza assinatura já existente", () => { expect(creationDecision({ user_id: "a", environment: "sandbox" }, "a", "sandbox")).toBe("ignore_replay"); });
  it("criação de assinatura nova solicita inserção", () => { expect(creationDecision(null, "a", "sandbox")).toBe("insert"); });
  it("aceita o catálogo Casal mensal existente", () => { expect(subscriptionEvent(event()).priceId).toBe("casal_monthly"); });
  it("recusa produto incompatível com preço", () => { const e = event(); for (const i of e.items) i.product.importMeta.externalId = "individual_plan"; expect(() => subscriptionEvent(e)).toThrow(); });
  it("recusa preço fora dos quatro planos existentes", () => { const e = event(); for (const i of e.items) i.price.importMeta.externalId = "unknown"; expect(() => subscriptionEvent(e)).toThrow(); });
  it("recusa múltiplos itens que seriam ignorados", () => { const e = event(); e.items.push(...event().items); expect(() => subscriptionEvent(e)).toThrow(); });
  it("recusa período invertido", () => { const e = event(); e.currentBillingPeriod.endsAt = "2026-11-14T00:00:00Z"; expect(() => subscriptionEvent(e)).toThrow(); });
  it("recusa estado desconhecido", () => { const e = event(); e.status = "paid_by_browser"; expect(() => subscriptionEvent(e)).toThrow(); });
  it("não permite reatribuir assinatura a outra conta", () => { expect(() => assertSubscriptionIdentity({ user_id: "a", environment: "sandbox" }, "b", "sandbox")).toThrow(); });
  it("não permite reatribuir assinatura a outro ambiente", () => { expect(() => assertSubscriptionIdentity({ user_id: "a", environment: "sandbox" }, "a", "live")).toThrow(); });
});