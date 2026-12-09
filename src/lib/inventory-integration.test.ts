import { describe, expect, it } from "vitest";
import { orderStockNeeds, orderStockShortages, unitFactor, recipeUnits } from "./inventory";

const ingredients = [
  { id: "carne", name: "Carne bovina", unit: "kg", stock: 1 },
  { id: "pao", name: "Pão", unit: "un", stock: 10 },
  { id: "molho", name: "Molho", unit: "l", stock: 0.04 },
];
const recipes = [{ id: "r1", menu_item_id: "burger", yield_quantity: 1 }, { id: "r2", menu_item_id: "extra", yield_quantity: 1 }];
const lines = [
  { recipe_id: "r1", ingredient_id: "carne", quantity: 150, unit: "g" },
  { recipe_id: "r1", ingredient_id: "pao", quantity: 1, unit: "un" },
  { recipe_id: "r1", ingredient_id: "molho", quantity: 25, unit: "ml" },
  { recipe_id: "r2", ingredient_id: "carne", quantity: 0.1, unit: null },
];

describe("integração cardápio, ficha técnica e estoque", () => {
  it("o prato por kg consome ingredientes proporcionalmente ao peso líquido", () => {
    const needs = orderStockNeeds([{ menu_item_id: "extra", quantity: 1, weight_kg: 0.45 }], recipes, lines, ingredients);
    expect(needs.find(n => n.id === "carne")?.needed).toBe(0.045);
  });
  it("converte 150 g em 0,150 kg e 25 ml em 0,025 L", () => {
    expect(unitFactor("g", "kg")! * 150).toBeCloseTo(0.15);
    expect(unitFactor("ml", "l")! * 25).toBeCloseTo(0.025);
  });
  it("recusa unidades incompatíveis", () => {
    expect(unitFactor("g", "l")).toBeNull();
    expect(unitFactor("un", "kg")).toBeNull();
    expect(recipeUnits("un")).toEqual(["un"]);
  });
  it("2 hambúrgueres consomem 0,3 kg de carne, 2 pães e 0,05 L de molho", () => {
    expect(orderStockNeeds([{ menu_item_id: "burger", quantity: 2 }], recipes, lines, ingredients)).toEqual([
      { id: "carne", name: "Carne bovina", unit: "kg", needed: 0.3, stock: 1 },
      { id: "pao", name: "Pão", unit: "un", needed: 2, stock: 10 },
      { id: "molho", name: "Molho", unit: "l", needed: 0.05, stock: 0.04 },
    ]);
  });
  it("adicional com ficha própria soma consumo; produto sem ficha não baixa", () => {
    const needs = orderStockNeeds([{ menu_item_id: "burger", quantity: 1 }, { menu_item_id: "extra", quantity: 2 }, { menu_item_id: "refri", quantity: 3 }], recipes, lines, ingredients);
    expect(needs.find(n => n.id === "carne")?.needed).toBe(0.35);
    expect(needs).toHaveLength(3);
  });
  it("aponta falta de estoque antes da confirmação", () => {
    expect(orderStockShortages([{ menu_item_id: "burger", quantity: 2 }], recipes, lines, ingredients).map(s => s.name)).toEqual(["Molho"]);
    expect(orderStockShortages([{ menu_item_id: "burger", quantity: 1 }], recipes, lines, ingredients)).toEqual([]);
  });
});

import { recipeLineCost as _lineCost, recipeMargin as _margin } from "./inventory";
describe("custos da ficha técnica no cadastro do produto", () => {
  it("custo do ingrediente converte gramas para o quilo do estoque", () => expect(_lineCost({ quantity: 150, unit: "g" }, { unit: "kg", average_cost: 40 })).toBe(6));
  it("custo do ingrediente por unidade multiplica pela quantidade", () => expect(_lineCost({ quantity: 2, unit: "un" }, { unit: "un", average_cost: 1.5 })).toBe(3));
  it("margem de contribuição é o preço menos o custo, com percentual sobre o preço", () => expect(_margin(30, 12)).toEqual({ value: 18, percent: 60 }));
  it("sem preço não há margem percentual", () => expect(_margin(0, 5).percent).toBeNull());
});
