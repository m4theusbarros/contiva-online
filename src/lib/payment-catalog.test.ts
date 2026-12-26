import { describe, expect, it } from "vitest";
import { checkoutPriceSchema, checkoutProduct, checkoutService, subscriptionIsActive } from "./payment-catalog";
import { subscriptionEvent } from "./payment-event";
describe("catálogo contratado", () => {
  for (const [name, service] of [["individual", "finance"], ["casal", "finance"], ["restaurant", "restaurant"], ["hospitality", "hospitality"], ["barbershop", "barbershop"]] as const) {
    for (const interval of ["monthly", "yearly"]) it(`${name} ${interval} libera apenas ${service}`, () => {
      const price = checkoutPriceSchema.parse(`${name}_${interval}`);
      expect(checkoutService(price)).toBe(service);
      expect(subscriptionEvent({ id: "sub_fixture", customerId: "ctm_fixture", status: "active", items: [{ price: { importMeta: { externalId: price } }, product: { importMeta: { externalId: `${name}_plan` } } }] }).productId).toBe(`${name}_plan`);
      expect(checkoutProduct(price)).toBe(`${name}_plan`);
    });
  }
  it("URL de sucesso ou status inventado não confirma assinatura", () => { expect(subscriptionIsActive("checkout.completed", null)).toBe(false); });
  it("assinatura ativa vencida não libera acesso", () => { expect(subscriptionIsActive("active", "2026-11-01T00:00:00Z", Date.parse("2026-11-16T00:00:00Z"))).toBe(false); });
});