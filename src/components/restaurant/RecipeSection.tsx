import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RECIPE_UNIT_LABEL, recipeLineCost, recipeMargin, recipeUnits } from "@/lib/inventory";
import { restaurantMoney as money } from "@/lib/restaurant";

export type RecipeDraftLine = { ingredient_id: string; quantity: number; unit: string };
type Ingredient = { id: string; name: string; unit: string; average_cost: number; active: boolean };
const selectClass = "h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm";

/** Technical sheet editor shown inside the menu item form: several stock ingredients per product, with costs and margin. */
export function RecipeSection({ ingredients, lines, onChange, price, yieldQuantity, saleUnit = "un" }: { ingredients: Ingredient[]; lines: RecipeDraftLine[]; onChange: (lines: RecipeDraftLine[]) => void; price: number; yieldQuantity: number; saleUnit?: string }) {
  const find = (id: string) => ingredients.find(i => i.id === id);
  const available = ingredients.filter(i => i.active && !lines.some(l => l.ingredient_id === i.id));
  const total = Math.round(lines.reduce((sum, l) => sum + recipeLineCost(l, find(l.ingredient_id)), 0) * 100) / 100;
  const unitCost = Math.round(total / (yieldQuantity > 0 ? yieldQuantity : 1) * 100) / 100;
  const margin = recipeMargin(price, unitCost);
  const update = (id: string, patch: Partial<RecipeDraftLine>) => onChange(lines.map(l => l.ingredient_id === id ? { ...l, ...patch } : l));
  return <section className="min-w-0 space-y-3 rounded-lg border border-border p-4 sm:col-span-2" aria-label="Ficha Técnica / Ingredientes">
    <div><h3 className="font-semibold">Ficha Técnica / Ingredientes</h3><p className="text-sm font-normal text-muted-foreground">Vincule os itens do estoque usados em {saleUnit === "kg" ? `um preparo que rende ${yieldQuantity.toLocaleString("pt-BR")} kg` : yieldQuantity === 1 ? "cada unidade vendida" : `um preparo que rende ${yieldQuantity.toLocaleString("pt-BR")} porções`}. Eles saem do estoque quando o pedido é enviado para preparo.</p></div>
    {lines.length > 0 && <div className="overflow-x-auto"><table className="w-full min-w-[34rem] text-sm"><thead><tr className="text-left text-xs text-muted-foreground"><th className="py-2 pr-2 font-medium">Ingrediente</th><th className="py-2 pr-2 font-medium">Quantidade</th><th className="py-2 pr-2 font-medium">Unidade</th><th className="py-2 pr-2 text-right font-medium">Custo individual</th><th className="py-2 pr-2 text-right font-medium">Custo total</th><th /></tr></thead>
      <tbody className="divide-y divide-border">{lines.map(l => { const i = find(l.ingredient_id); const name = i?.name ?? "Insumo"; return <tr key={l.ingredient_id}>
        <td className="py-2 pr-2 font-medium break-words">{name}</td>
        <td className="py-2 pr-2"><Input className="w-24" aria-label={`Quantidade de ${name}`} type="number" min="0.0001" step="0.0001" required value={l.quantity || ""} onChange={e => update(l.ingredient_id, { quantity: Number(e.target.value) })} /></td>
        <td className="py-2 pr-2"><select className={selectClass} aria-label={`Unidade de ${name}`} value={l.unit} onChange={e => update(l.ingredient_id, { unit: e.target.value })}>{recipeUnits(i?.unit ?? "un").map(u => <option key={u} value={u}>{RECIPE_UNIT_LABEL[u]}</option>)}</select></td>
        <td className="py-2 pr-2 text-right whitespace-nowrap">{money(Number(i?.average_cost ?? 0))}/{RECIPE_UNIT_LABEL[i?.unit ?? "un"]}</td>
        <td className="py-2 pr-2 text-right whitespace-nowrap">{money(recipeLineCost(l, i))}</td>
        <td className="py-2 text-right"><Button type="button" size="icon" variant="ghost" title="Remover ingrediente" aria-label={`Remover ${name}`} onClick={() => onChange(lines.filter(x => x.ingredient_id !== l.ingredient_id))}><Trash2 size={16} /></Button></td>
      </tr>; })}</tbody></table></div>}
    {ingredients.length === 0 ? <p className="text-sm font-normal text-muted-foreground">Cadastre os insumos em Estoque e custos para vinculá-los a este produto.</p> : <label className="grid max-w-sm gap-1 text-sm font-medium">Adicionar ingrediente<select className={selectClass} value="" disabled={!available.length} onChange={e => { const i = find(e.target.value); if (i) onChange([...lines, { ingredient_id: i.id, quantity: 1, unit: recipeUnits(i.unit)[0] ?? i.unit }]); }}><option value="">{available.length ? "Selecione um item do estoque" : "Todos os insumos já foram adicionados"}</option>{available.map(i => <option key={i.id} value={i.id}>{i.name} ({RECIPE_UNIT_LABEL[i.unit] ?? i.unit})</option>)}</select></label>}
    {lines.length > 0 && <dl className="grid grid-cols-2 gap-3 border-t border-border pt-3 text-sm lg:grid-cols-4">
      <div><dt className="text-muted-foreground">Custo total de produção</dt><dd className="font-semibold">{money(total)}</dd></div>
      <div><dt className="text-muted-foreground">{saleUnit === "kg" ? "Custo por kg" : "Custo por unidade"}</dt><dd className="font-semibold">{money(unitCost)}</dd></div>
      <div><dt className="text-muted-foreground">Margem de contribuição</dt><dd className="font-semibold">{money(margin.value)}</dd></div>
      <div><dt className="text-muted-foreground">Margem sobre o preço</dt><dd className="font-semibold">{margin.percent == null ? "Informe o preço" : `${margin.percent.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`}</dd></div>
    </dl>}
  </section>;
}
