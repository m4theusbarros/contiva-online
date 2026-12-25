import { z } from "zod";

export const checkoutPriceSchema = z.enum(["individual_monthly", "individual_yearly", "casal_monthly", "casal_yearly", "restaurant_monthly", "restaurant_yearly", "hospitality_monthly", "hospitality_yearly", "barbershop_monthly", "barbershop_yearly"]);
export type CheckoutPrice = z.infer<typeof checkoutPriceSchema>;
export function checkoutProduct(price: CheckoutPrice) {
  return `${price.split("_")[0]}_plan`;
}
export function checkoutService(price: CheckoutPrice): "finance" | "restaurant" | "hospitality" | "barbershop" | "barbershop" {
  return price.startsWith("barbershop_") ? "barbershop" : price.startsWith("restaurant_") ? "restaurant" : price.startsWith("hospitality_") ? "hospitality" : "finance";
}
export function subscriptionIsActive(status: string, endsAt: string | null, now = Date.now()) {
  return (["active", "trialing", "past_due"].includes(status) && (!endsAt || Date.parse(endsAt) > now)) || (status === "canceled" && Boolean(endsAt) && Date.parse(endsAt ?? "") > now);
}