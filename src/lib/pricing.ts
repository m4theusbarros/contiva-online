const r2 = (n: number) => Math.round(n * 100) / 100;
/** Margin is profit as a share of the SALE PRICE; markup is the increase over COST. Operating expenses are a share of the price. */
export function priceFromMargin(cost: number, marginPercent: number, operatingPercent = 0) {
  const share = 1 - marginPercent / 100 - operatingPercent / 100;
  return cost > 0 && share > 0 ? r2(cost / share) : null;
}
export function priceFromMarkup(cost: number, markupPercent: number) {
  return cost > 0 && markupPercent >= 0 ? r2(cost * (1 + markupPercent / 100)) : null;
}
/** Lowest price that pays ingredients and operating expenses with no profit. */
export const minimumPrice = (cost: number, operatingPercent = 0) => priceFromMargin(cost, 0, operatingPercent);
export function priceAnalysis(price: number, cost: number, operatingPercent = 0) {
  const operating = r2(price * operatingPercent / 100), profit = r2(price - cost - operating);
  return { operating, profit, marginPercent: price > 0 ? Math.round(profit / price * 1000) / 10 : null, markupPercent: cost > 0 ? Math.round((price - cost) / cost * 1000) / 10 : null };
}
export type PricingMode = "margin" | "markup" | "manual";
/** Suggestion for one product; never changes the menu by itself. */
export function priceSuggestion(input: { cost: number; currentPrice: number; mode: PricingMode; value: number; operatingPercent: number }) {
  const { cost, currentPrice, mode, value, operatingPercent } = input;
  const recommended = mode === "margin" ? priceFromMargin(cost, value, operatingPercent) : mode === "markup" ? priceFromMarkup(cost, value) : value > 0 ? r2(value) : null;
  return { minimum: minimumPrice(cost, operatingPercent), recommended,
    result: recommended === null ? null : priceAnalysis(recommended, cost, operatingPercent),
    current: priceAnalysis(currentPrice, cost, operatingPercent),
    difference: recommended === null ? null : r2(recommended - currentPrice) };
}
