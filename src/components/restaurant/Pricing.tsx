import { useEffect, useState } from "react";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Fact, Segmented, pct } from "@/components/BusinessTrends";
import { priceSuggestion, type PricingMode } from "@/lib/pricing";
import { sheetUnitCost } from "@/lib/restaurant-insights";
import { restaurantMoney as money, restaurantPermissions } from "@/lib/restaurant";

export const restSettingsOptions = (org: string) => queryOptions({ queryKey: ["rest-settings", org], queryFn: async () => {
  const r = await supabase.from("rest_settings").select("operating_expense_percent,late_after_minutes").eq("org_id", org).maybeSingle();
  if (r.error) throw r.error;
  return { operating: Number(r.data?.operating_expense_percent ?? 0), lateAfter: r.data?.late_after_minutes ?? 30 };
} });
type Menu = { id: string; name: string; category: string; price: number };
type Props = { org: string; role: string | null; menu: Menu[]; recipes: { id: string; menu_item_id: string; yield_quantity: number }[]; lines: { recipe_id: string; ingredient_id: string; quantity: number; unit: string | null }[]; ingredients: { id: string; unit: string; average_cost: number }[]; refresh: () => Promise<unknown>; onMenu: () => void };
const num = (s: string) => Number(s.replace(",", "."));

export function Pricing({ org, role, menu, recipes, lines, ingredients, refresh, onMenu }: Props) {
  const qc = useQueryClient(), manage = restaurantPermissions(role).manage;
  const settings = useQuery(restSettingsOptions(org));
  const [operating, setOperating] = useState("0"), [mode, setMode] = useState<PricingMode>("margin"), [value, setValue] = useState("30"), [manual, setManual] = useState<Record<string, string>>({}), [category, setCategory] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { if (settings.data) setOperating(String(settings.data.operating)); }, [settings.data]);
  const op = Math.max(0, Math.min(95, num(operating) || 0)), v = num(value) || 0;
  const invalid = mode === "margin" && v + op >= 100;
  const categories = [...new Set(menu.map(m => m.category))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const rows = menu.filter(m => !category || m.category === category).map(m => {
    const cost = sheetUnitCost(m.id, recipes, lines, ingredients);
    return { m, cost, s: cost === null ? null : priceSuggestion({ cost, currentPrice: Number(m.price), mode, value: mode === "manual" ? num(manual[m.id] ?? "") || 0 : v, operatingPercent: op }) };
  });
  const priced = rows.filter(r => r.s), below = priced.filter(r => r.s?.minimum != null && Number(r.m.price) < r.s.minimum).length;
  const saveSettings = async () => {
    setBusy(true);
    const r = await supabase.from("rest_settings").upsert({ org_id: org, operating_expense_percent: op, updated_at: new Date().toISOString() }, { onConflict: "org_id" });
    setBusy(false);
    if (r.error) { toast.error("Não foi possível salvar o percentual."); return; }
    toast.success("Percentual de despesas operacionais salvo."); await qc.invalidateQueries({ queryKey: ["rest-settings", org] });
  };
  const apply = async (m: Menu, price: number) => {
    if (!window.confirm(`Alterar o preço de "${m.name}" de ${money(Number(m.price))} para ${money(price)} no cardápio?\n\nPedidos já abertos mantêm o preço antigo.`)) return;
    setBusy(true);
    const r = await supabase.from("rest_menu_items").update({ price }).eq("id", m.id).eq("org_id", org);
    setBusy(false);
    if (r.error) { toast.error("Não foi possível alterar o preço."); return; }
    toast.success(`Preço de ${m.name} atualizado.`); await refresh();
  };
  return <section className="min-w-0 space-y-6 py-3">
    <header><h2 className="text-xl font-bold">Precificação sugerida</h2><p className="text-sm text-muted-foreground">Sugestões a partir do custo da ficha técnica. Nenhum preço muda sem a sua confirmação.</p></header>
    <div className="biz-filters">
      <label className="grid gap-1 text-sm">Despesas operacionais (% do faturamento)<Input aria-label="Despesas operacionais em percentual" disabled={!manage} type="number" min="0" max="95" step="0.1" value={operating} onChange={e => setOperating(e.target.value)} /></label>
      {manage && <Button variant="outline" disabled={busy || op === settings.data?.operating} onClick={() => void saveSettings()}><Check className="h-4 w-4" />Salvar percentual</Button>}
      <label className="grid gap-1 text-sm">Categoria<select aria-label="Categoria da precificação" className="h-10 rounded-md border border-input bg-background px-3 text-sm" value={category} onChange={e => setCategory(e.target.value)}><option value="">Todas</option>{categories.map(c => <option key={c} value={c}>{c}</option>)}</select></label>
      <p className="col-span-full w-full text-xs text-muted-foreground">Aluguel, salários, energia, taxas e impostos como parcela estimada de cada venda. Deixe 0 para considerar só os ingredientes.</p>
    </div>
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3"><div className="space-y-1"><p className="text-sm font-medium">Calcular por</p><Segmented label="Forma de cálculo" value={mode} onChange={setMode} options={[["margin", "Margem de lucro"], ["markup", "Markup"], ["manual", "Preço manual"]]} /></div>
        {mode !== "manual" && <label className="grid gap-1 text-sm">{mode === "margin" ? "Margem desejada (%)" : "Markup (%)"}<Input className="w-32" aria-label={mode === "margin" ? "Margem desejada" : "Markup"} type="number" min="0" step="0.1" value={value} onChange={e => setValue(e.target.value)} /></label>}</div>
      <p className="text-sm text-muted-foreground">{mode === "margin" ? "Margem: quanto de cada venda sobra como lucro, calculado sobre o preço de venda. Ex.: custo R$ 10 com margem de 50% → preço R$ 20." : mode === "markup" ? "Markup: acréscimo aplicado sobre o custo. Ex.: custo R$ 10 com markup de 50% → preço R$ 15 (margem de 33,3%)." : "Digite o preço que pretende praticar em cada produto para ver lucro e margem antes de decidir."}</p>
      {invalid && <p className="text-sm text-destructive">Margem e despesas operacionais somam 100% ou mais do preço. Reduza um dos percentuais.</p>}
    </div>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3"><Fact label="Produtos com ficha técnica" value={`${priced.length} de ${rows.length}`} /><Fact label="Abaixo do preço mínimo" value={below} tone={below ? "text-destructive" : ""} /><Fact label="Despesas operacionais consideradas" value={pct(op)} /></div>
    <div className="biz-table"><table className="w-full text-sm" style={{ minWidth: "56rem" }}><thead><tr className="text-left"><th className="px-2 py-3">Produto</th><th className="px-2 py-3 text-right">Custo</th><th className="px-2 py-3 text-right">Preço atual</th><th className="px-2 py-3 text-right">Margem atual</th><th className="px-2 py-3 text-right">Preço mínimo</th><th className="px-2 py-3 text-right">Preço recomendado</th><th className="px-2 py-3 text-right">Lucro estimado</th><th className="px-2 py-3 text-right">Margem</th><th className="px-2 py-3 text-right">Diferença</th>{manage && <th className="px-2 py-3"><span className="sr-only">Aplicar</span></th>}</tr></thead>
      <tbody>{rows.map(({ m, cost, s }) => <tr key={m.id} className="border-t border-border align-middle">
        <th className="min-w-32 px-2 py-3 text-left font-medium"><span className="break-words">{m.name}</span><span className="block text-xs font-normal text-muted-foreground">{m.category}</span></th>
        {!s || cost === null ? <><td className="px-2 py-3 text-right text-muted-foreground">—</td><td className="whitespace-nowrap px-2 py-3 text-right">{money(Number(m.price))}</td><td colSpan={manage ? 7 : 6} className="px-2 py-3 text-sm text-muted-foreground">Sem ficha técnica. <button type="button" className="underline" onClick={onMenu}>Cadastrar ingredientes no Cardápio</button></td></> : <>
          <td className="whitespace-nowrap px-2 py-3 text-right">{money(cost)}</td>
          <td className="whitespace-nowrap px-2 py-3 text-right">{money(Number(m.price))}</td>
          <td className={`whitespace-nowrap px-2 py-3 text-right ${(s.current.marginPercent ?? 0) < 0 ? "text-destructive" : ""}`}>{s.current.marginPercent === null ? "—" : pct(s.current.marginPercent)}</td>
          <td className="whitespace-nowrap px-2 py-3 text-right">{s.minimum === null ? "—" : money(s.minimum)}</td>
          <td className="whitespace-nowrap px-2 py-3 text-right font-semibold">{mode === "manual" ? <Input className="ml-auto h-9 w-28 text-right" aria-label={`Preço manual de ${m.name}`} type="number" min="0" step="0.01" placeholder={String(m.price)} value={manual[m.id] ?? ""} onChange={e => setManual({ ...manual, [m.id]: e.target.value })} /> : s.recommended === null ? "—" : money(s.recommended)}</td>
          <td className={`whitespace-nowrap px-2 py-3 text-right ${s.result && s.result.profit < 0 ? "text-destructive" : ""}`}>{s.result ? money(s.result.profit) : "—"}</td>
          <td className="whitespace-nowrap px-2 py-3 text-right">{s.result?.marginPercent == null ? "—" : pct(s.result.marginPercent)}{s.result?.markupPercent != null && <span className="block text-xs text-muted-foreground">markup {pct(s.result.markupPercent)}</span>}</td>
          <td className={`whitespace-nowrap px-2 py-3 text-right ${s.difference !== null && s.difference > 0 ? "text-primary" : ""}`}>{s.difference === null ? "—" : `${s.difference > 0 ? "+" : s.difference < 0 ? "−" : ""}${money(Math.abs(s.difference))}`}</td>
          {manage && <td className="px-2 py-3 text-right"><Button size="sm" variant="outline" disabled={busy || s.recommended === null || s.recommended <= 0 || s.difference === 0} onClick={() => s.recommended !== null && void apply(m, s.recommended)}>Aplicar</Button></td>}
        </>}
      </tr>)}</tbody></table></div>
    {!rows.length && <p className="text-sm text-muted-foreground">Nenhum produto no cardápio.</p>}
    <p className="text-xs text-muted-foreground">Lucro estimado = preço − custo dos ingredientes − despesas operacionais. O custo usa o custo médio atual de cada insumo.</p>
  </section>;
}
