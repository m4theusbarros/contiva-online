import { createFileRoute } from "@tanstack/react-router";
import type { PaddleEnv } from "@/lib/paddle.server";

/* eslint-disable @typescript-eslint/no-explicit-any */
async function db() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function onCreated(data: any, env: PaddleEnv) {
  const { verifyPaymentBinding } = await import("@/lib/payment-binding.server");
  const { getWebhookSecret } = await import("@/lib/paddle.server");
  const binding = await verifyPaymentBinding(data.customData, getWebhookSecret(env));
  const userId = binding.userId;
  const item = data.items?.[0];
  const priceId = item?.price?.importMeta?.externalId;
  const productId = item?.product?.importMeta?.externalId;
  const expectedProduct = binding.priceId.startsWith("casal_") ? "casal_plan" : "individual_plan";
  if (binding.environment !== env || binding.priceId !== priceId || productId !== expectedProduct) throw new Error("Invalid subscription catalog binding");
  const { error } = await (await db()).from("subscriptions").upsert(
    {
      user_id: userId,
      paddle_subscription_id: data.id,
      paddle_customer_id: data.customerId,
      product_id: productId,
      price_id: priceId,
      status: data.status,
      current_period_start: data.currentBillingPeriod?.startsAt,
      current_period_end: data.currentBillingPeriod?.endsAt,
      environment: env,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "paddle_subscription_id" },
  );
  if (error) throw error;
}

async function onUpdated(data: any, env: PaddleEnv) {
  const item = data.items?.[0];
  const priceId = item?.price?.importMeta?.externalId;
  const productId = item?.product?.importMeta?.externalId;
  const { error } = await (await db())
    .from("subscriptions")
    .update({
      status: data.status,
      current_period_start: data.currentBillingPeriod?.startsAt,
      current_period_end: data.currentBillingPeriod?.endsAt,
      cancel_at_period_end: data.scheduledChange?.action === "cancel",
      ...(priceId && productId ? { price_id: priceId, product_id: productId } : {}),
      updated_at: new Date().toISOString(),
    })
    .eq("paddle_subscription_id", data.id)
    .eq("environment", env);
  if (error) throw error;
}

async function onCanceled(data: any, env: PaddleEnv) {
  const { error } = await (await db())
    .from("subscriptions")
    .update({ status: "canceled", updated_at: new Date().toISOString() })
    .eq("paddle_subscription_id", data.id)
    .eq("environment", env);
  if (error) throw error;
}

export const Route = createFileRoute("/api/public/payments/webhook")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const env = (new URL(request.url).searchParams.get("env") === "live" ? "live" : "sandbox") as PaddleEnv;
        try {
          const { verifyWebhook, EventName } = await import("@/lib/paddle.server");
          const event = await verifyWebhook(request, env);
          if (event.eventType === EventName.SubscriptionCreated) await onCreated(event.data, env);
          else if (event.eventType === EventName.SubscriptionUpdated) await onUpdated(event.data, env);
          else if (event.eventType === EventName.SubscriptionCanceled) await onCanceled(event.data, env);
          return Response.json({ received: true });
        } catch (e) {
          console.error("Payment webhook processing failed", e instanceof Error ? e.name : "UnknownError");
          return new Response("Webhook error", { status: 400 });
        }
      },
    },
  },
});
