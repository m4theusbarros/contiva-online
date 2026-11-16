import { resolvePaddlePrice, prepareCheckout } from "@/utils/payments.functions";
import { checkoutPriceSchema, checkoutService } from "./payment-catalog";

const clientToken = import.meta.env["VITE_PAYMENTS_CLIENT_TOKEN"] as string | undefined;

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Paddle: any;
  }
}

export function getPaddleEnvironment(): "sandbox" | "live" {
  return clientToken?.startsWith("test_") ? "sandbox" : "live";
}

let ready: Promise<void> | null = null;
export function initializePaddle() {
  if (ready) return ready;
  if (!clientToken) return Promise.reject(new Error("Pagamento indisponível neste ambiente."));
  ready = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
    script.onload = () => {
      window.Paddle.Environment.set(getPaddleEnvironment() === "sandbox" ? "sandbox" : "production");
      window.Paddle.Initialize({ token: clientToken });
      resolve();
    };
    script.onerror = (e) => {
      ready = null;
      reject(e);
    };
    document.head.appendChild(script);
  });
  return ready;
}

export function getPaddlePriceId(priceId: string): Promise<string> {
  return resolvePaddlePrice({ data: { priceId, environment: getPaddleEnvironment() } });
}

export async function openCheckout(o: { priceId: string; userId: string; email?: string | undefined }) {
  await initializePaddle();
  const priceId = checkoutPriceSchema.parse(o.priceId);
  const checkout = await prepareCheckout({ data: { priceId } });
  window.Paddle.Checkout.open({
    items: [{ priceId: checkout.priceId, quantity: 1 }],
    customer: o.email ? { email: o.email } : undefined,
    customData: checkout.customData,
    settings: {
      displayMode: "overlay",
      locale: "pt",
      successUrl: `${window.location.origin}/checkout-sucesso?servico=${checkoutService(priceId)}`,
      allowLogout: false,
      variant: "one-page",
    },
  });
}
