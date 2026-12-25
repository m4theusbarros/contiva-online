import { z } from "zod";
import { checkoutPriceSchema, checkoutProduct } from "./payment-catalog";

const price = checkoutPriceSchema;
const item = z.object({
  price: z.object({ importMeta: z.object({ externalId: price }) }),
  product: z.object({ importMeta: z.object({ externalId: z.enum(["individual_plan", "casal_plan", "restaurant_plan", "hospitality_plan", "barbershop_plan"]) }) }),
});
const period = z.object({ startsAt: z.string().datetime({ offset: true }), endsAt: z.string().datetime({ offset: true }) });
const schema = z.object({
  id: z.string().regex(/^sub_[a-z0-9]+$/),
  customerId: z.string().regex(/^ctm_[a-z0-9]+$/),
  status: z.enum(["active", "trialing", "past_due", "paused", "canceled"]),
  items: z.array(item).length(1),
  currentBillingPeriod: period.nullish(),
  scheduledChange: z.object({ action: z.string() }).nullish(),
  customData: z.unknown().optional(),
});

/** Provider signature is validated separately before this parser is called. */
export function subscriptionEvent(input: unknown) {
  const data = schema.parse(input);
  const catalog = data.items[0];
  if (!catalog) throw new Error("Missing subscription item");
  const priceId = catalog.price.importMeta.externalId;
  const productId = catalog.product.importMeta.externalId;
  if (productId !== checkoutProduct(priceId)) throw new Error("Invalid subscription catalog");
  const p = data.currentBillingPeriod;
  if (p && Date.parse(p.endsAt) <= Date.parse(p.startsAt)) throw new Error("Invalid billing period");
  return { ...data, priceId, productId };
}

export function assertSubscriptionIdentity(existing: { user_id: string; environment: string }, userId: string, environment: string) {
  if (existing.user_id !== userId || existing.environment !== environment) throw new Error("Subscription identity mismatch");
}

export function creationDecision(existing: { user_id: string; environment: string } | null, userId: string, environment: string) {
  if (!existing) return "insert";
  assertSubscriptionIdentity(existing, userId, environment);
  return "ignore_replay";
}