import { createFileRoute } from "@tanstack/react-router";
import type { PaddleEnv } from "@/lib/paddle.server";
import { creationDecision, subscriptionEvent } from "@/lib/payment-event";

async function db() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function onCreated(input: unknown, env: PaddleEnv) {
  const data = subscriptionEvent(input);
  const { verifyPaymentBinding } = await import("@/lib/payment-binding.server");
  const { getWebhookSecret } = await import("@/lib/paddle.server");
  const binding = await verifyPaymentBinding(data.customData, getWebhookSecret(env));
  const userId = binding.userId;
  const { priceId, productId } = data;
  const expectedProduct = binding.priceId.startsWith("casal_") ? "casal_plan" : "individual_plan";
  if (binding.environment !== env || binding.priceId !== priceId || productId !== expectedProduct) throw new Error("Invalid subscription catalog binding");
  const client = await db();
  const { data: existing, error: lookupError } = await client.from("subscriptions")
    .select("user_id, environment").eq("paddle_subscription_id", data.id).maybeSingle();
  if (lookupError) throw lookupError;
  if (creationDecision(existing, userId, env) === "ignore_replay") {
    // A replay of creation must not reset a later cancellation or state change.
    return;
  }
  const { error } = await client.from("subscriptions").insert(
    {
      user_id: userId,
      paddle_subscription_id: data.id,
      paddle_customer_id: data.customerId,
      product_id: productId,
      price_id: priceId,
      status: data.status,
      current_period_start: data.currentBillingPeriod?.startsAt ?? null,
      current_period_end: data.currentBillingPeriod?.endsAt ?? null,
      environment: env,
      updated_at: new Date().toISOString(),
    },
  );
  if (error) throw error;
}

async function onUpdated(input: unknown, env: PaddleEnv) {
  const data = subscriptionEvent(input);
  const { priceId, productId } = data;
  const { data: written, error } = await (await db())
    .from("subscriptions")
    .update({
      status: data.status,
      current_period_start: data.currentBillingPeriod?.startsAt ?? null,
      current_period_end: data.currentBillingPeriod?.endsAt ?? null,
      cancel_at_period_end: data.scheduledChange?.action === "cancel",
      price_id: priceId, product_id: productId,
      updated_at: new Date().toISOString(),
    })
    .eq("paddle_subscription_id", data.id)
    .eq("environment", env).select("id");
  if (error) throw error;
  if (!written?.length) throw new Error("Subscription not registered; retry required");
}

async function onCanceled(input: unknown, env: PaddleEnv) {
  const data = subscriptionEvent(input);
  if (data.status !== "canceled") throw new Error("Invalid canceled status");
  const { data: written, error } = await (await db())
    .from("subscriptions")
    .update({ status: "canceled", updated_at: new Date().toISOString() })
    .eq("paddle_subscription_id", data.id)
    .eq("environment", env).select("id");
  if (error) throw error;
  if (!written?.length) throw new Error("Subscription not registered; retry required");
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
