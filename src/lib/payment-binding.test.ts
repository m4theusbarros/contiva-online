import { webcrypto } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { signPaymentBinding, verifyPaymentBinding } from "./payment-binding.server";

vi.stubGlobal("crypto", webcrypto);
const binding = { userId: "00000000-0000-4000-8000-000000000001", priceId: "casal_monthly", environment: "sandbox" } as const;
const secret = "synthetic-test-secret-not-a-real-credential";
describe("associação segura de pagamento", () => {
  it("aceita associação assinada no servidor", async () => {
    expect(await verifyPaymentBinding(await signPaymentBinding(binding, secret), secret)).toEqual(binding);
  });
  it("recusa userId modificado no navegador", async () => {
    const proof = await signPaymentBinding(binding, secret);
    proof.paymentBinding = proof.paymentBinding.replace(binding.userId, "00000000-0000-4000-8000-000000000002");
    await expect(verifyPaymentBinding(proof, secret)).rejects.toThrow();
  });
  it("recusa plano adulterado", async () => {
    const proof = await signPaymentBinding(binding, secret);
    proof.paymentBinding = proof.paymentBinding.replace("casal_monthly", "individual_monthly");
    await expect(verifyPaymentBinding(proof, secret)).rejects.toThrow();
  });
  it("recusa assinatura de outro ambiente", async () => {
    const proof = await signPaymentBinding(binding, secret);
    await expect(verifyPaymentBinding(proof, "synthetic-other-environment-key")).rejects.toThrow();
  });
});