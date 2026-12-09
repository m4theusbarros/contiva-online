export function recipeCost(lines: { quantity: number; average_cost: number }[], yieldQuantity: number) {
  if (!(yieldQuantity > 0)) throw new Error("Rendimento inválido");
  return Math.round(lines.reduce((total, line) => total + line.quantity * line.average_cost, 0) / yieldQuantity * 100) / 100;
}
export function cmvSummary(rows: { covered: boolean; cost: number; revenue: number }[]) {
  const covered = rows.filter(row => row.covered);
  const cost = Math.round(covered.reduce((sum, row) => sum + row.cost, 0) * 100) / 100;
  const revenue = Math.round(covered.reduce((sum, row) => sum + row.revenue, 0) * 100) / 100;
  return { cost, revenue, percent: revenue ? cost / revenue * 100 : 0, missing: rows.length - covered.length };
}
export function stockAttention<T extends { active: boolean; stock: number; minimum: number }>(rows: T[]) {
  return rows.filter(row => row.active && Number(row.stock) <= Number(row.minimum)).sort((a,b)=>Number(a.stock)-Number(b.stock));
}export type IngredientUnit = "kg" | "l" | "un";
export const RECIPE_UNIT_LABEL: Record<string, string> = { kg: "kg", g: "g", l: "L", ml: "ml", un: "unidade" };
/** Units a recipe line may use for an ingredient stocked in `stockUnit`. Mirrors rest_unit_factor in the database. */
export function recipeUnits(stockUnit: string): string[] {
  return stockUnit === "kg" ? ["g", "kg"] : stockUnit === "l" ? ["ml", "l"] : ["un"];
}
/** Factor converting a recipe quantity in `from` into the ingredient's stock unit `to`; null when incompatible. */
export function unitFactor(from: string, to: string): number | null {
  if (from === to) return 1;
  if ((from === "g" && to === "kg") || (from === "ml" && to === "l")) return 0.001;
  return null;
}
const round4 = (n: number) => Math.round(n * 10000) / 10000;
type RecipeRow = { id: string; menu_item_id: string; yield_quantity: number };
type LineRow = { recipe_id: string; ingredient_id: string; quantity: number; unit?: string | null };
type StockRow = { id: string; name: string; unit: string; stock: number };
/** Ingredients an order consumes on confirmation, in stock units, from the current technical sheets. Items without a sheet consume nothing. */
export function orderStockNeeds(items: { menu_item_id: string; quantity: number; weight_kg?: number | null }[], recipes: RecipeRow[], lines: LineRow[], ingredients: StockRow[]) {
  const needs = new Map<string, number>();
  for (const item of items) {
    const recipe = recipes.find(r => r.menu_item_id === item.menu_item_id);
    if (!recipe || !(Number(recipe.yield_quantity) > 0)) continue;
    for (const line of lines.filter(l => l.recipe_id === recipe.id)) {
      const ingredient = ingredients.find(i => i.id === line.ingredient_id);
      const factor = ingredient && unitFactor(line.unit || ingredient.unit, ingredient.unit);
      if (!ingredient || factor == null) continue;
      needs.set(ingredient.id, (needs.get(ingredient.id) ?? 0) + Number(line.quantity) * factor / Number(recipe.yield_quantity) * (item.weight_kg ?? item.quantity));
    }
  }
  return [...needs].map(([id, needed]) => { const i = ingredients.find(x => x.id === id)!; return { id, name: i.name, unit: i.unit, needed: round4(needed), stock: Number(i.stock) }; });
}
/** Ingredients whose stock does not cover what the order needs. */
export function orderStockShortages(...args: Parameters<typeof orderStockNeeds>) {
  return orderStockNeeds(...args).filter(n => n.needed > n.stock);
}

/** Cost of one technical-sheet line: quantity converted to the stock unit times the ingredient's average cost. */
export function recipeLineCost(line: { quantity: number; unit?: string | null }, ingredient?: { unit: string; average_cost: number }) {
  if (!ingredient) return 0;
  return Math.round(Number(line.quantity) * (unitFactor(line.unit || ingredient.unit, ingredient.unit) ?? 1) * Number(ingredient.average_cost) * 100) / 100;
}
/** Contribution margin of a product: sale price minus unit cost, and its share of the price (null without a price). */
export function recipeMargin(price: number, unitCost: number) {
  const value = Math.round((price - unitCost) * 100) / 100;
  return { value, percent: price > 0 ? value / price * 100 : null };
}
