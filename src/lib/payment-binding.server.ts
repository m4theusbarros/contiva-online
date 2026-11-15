import { z } from "zod";

const bindingSchema = z.object({
  userId: z.string().uuid(),
  priceId: z.enum(["individual_monthly", "individual_yearly", "casal_monthly", "casal_yearly"]),
  environment: z.enum(["sandbox", "live"]),
});
export type PaymentBinding = z.infer<typeof bindingSchema>;
const bytes = (s: string) => new TextEncoder().encode(s);
async function key(secret: string) {
  return crypto.subtle.importKey("raw", bytes(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}
export async function signPaymentBinding(binding: PaymentBinding, secret: string) {
  const payload = JSON.stringify(bindingSchema.parse(binding));
  const signature = await crypto.subtle.sign("HMAC", await key(secret), bytes("contiva-checkout-v1:" + payload));
  return { paymentBinding: payload, paymentSignature: Array.from(new Uint8Array(signature), b => b.toString(16).padStart(2, "0")).join("") };
}
export async function verifyPaymentBinding(customData: unknown, secret: string): Promise<PaymentBinding> {
  const data = z.object({ paymentBinding: z.string().max(1000), paymentSignature: z.string().regex(/^[a-f0-9]{64}$/) }).parse(customData);
  const signature = Uint8Array.from(data.paymentSignature.match(/../g) ?? [], b => parseInt(b, 16));
  const valid = await crypto.subtle.verify("HMAC", await key(secret), signature, bytes("contiva-checkout-v1:" + data.paymentBinding));
  if (!valid) throw new Error("Invalid checkout binding");
  return bindingSchema.parse(JSON.parse(data.paymentBinding));
}