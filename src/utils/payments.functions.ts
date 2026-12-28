import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { checkoutPriceSchema } from "@/lib/payment-catalog";

type Env = "sandbox" | "live";

export const resolvePaddlePrice = createServerFn({ method: "GET" })
  .inputValidator((data: { priceId: string; environment: Env }) => {
    if (!checkoutPriceSchema.safeParse(data.priceId).success) throw new Error("Preço inválido");
    if (data.environment !== "sandbox" && data.environment !== "live") throw new Error("Ambiente inválido");
    return data;
  })
  .handler(async ({ data }) => {
    const { gatewayFetch } = await import("@/lib/paddle.server");
    const response = await gatewayFetch(data.environment, `/prices?external_id=${encodeURIComponent(data.priceId)}&status=active&order_by=created_at%5BDESC%5D`);
    const result = (await response.json()) as { data?: { id: string }[] };
    if (!result.data?.length) throw new Error("Preço indisponível");
    const price = result.data?.[0];
    if (!response.ok || !price) throw new Error("Preço indisponível");
    return price.id;
  });

/** The caller selects a price, never an account or entitlement environment. */
export const prepareCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ priceId: checkoutPriceSchema }).parse(input))
  .handler(async ({ data, context }) => {
    const environment = import.meta.env["VITE_PAYMENTS_CLIENT_TOKEN"]?.startsWith("test_") ? "sandbox" : "live";
    const { gatewayFetch, getWebhookSecret } = await import("@/lib/paddle.server");
    const response = await gatewayFetch(environment, `/prices?external_id=${encodeURIComponent(data.priceId)}&status=active&order_by=created_at%5BDESC%5D`);
    const result = z.object({ data: z.array(z.object({ id: z.string().min(1) })) }).parse(await response.json());
    const price = result.data[0];
    if (!response.ok || !price) throw new Error("Preço indisponível");
    const { signPaymentBinding } = await import("@/lib/payment-binding.server");
    const customData = await signPaymentBinding({ userId: context.userId, priceId: data.priceId, environment }, getWebhookSecret(environment));
    return { priceId: price.id, customData };
  });

/** Opens the customer portal (cancel, change card, invoices) for the caller's latest subscription. */
export const customerPortal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ environment: z.enum(["sandbox", "live"]) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: sub } = await context.supabase
      .from("subscriptions")
      .select("paddle_customer_id, paddle_subscription_id, environment")
      .eq("user_id", context.userId)
      .eq("environment", data.environment)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!sub) throw new Error("Nenhuma assinatura encontrada");
    const { getPaddleClient } = await import("@/lib/paddle.server");
    const paddle = getPaddleClient(sub.environment as Env);
    const s = await paddle.customerPortalSessions.create(sub.paddle_customer_id, [sub.paddle_subscription_id]);
    return s.urls.general.overview;
  });
