import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, Package, ArrowUpRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { productPerformance, restaurantCostVisible, type SalesItem } from "@/lib/restaurant-performance";
import { restaurantMoney as money } from "@/lib/restaurant";
import { csv, downloadText } from "@/lib/exports";

export function SalesPerformance({ org, role, onStock }: { org: string; role: string | null; onStock: () => void }) {
  const costVisible = restaurantCostVisible(role);
  const q = useQuery({ queryKey: ["restaurant-performance", org, role], queryFn: async () => {
    const read = async <T,>(fetch: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) => {
      const all: T[] = [];
      for (let start = 0; ; start += 500) { const r = await fetch(start, start + 499); if (r.error) throw r.error; all.push(...r.data ?? []); if ((r.data?.length ?? 0) < 500) return all; }
    };
    const [orders, items, costs] = await Promise.all([
      read((a, b) => supabase.from("rest_orders").select("id,status,created_at,closed_at").eq("org_id", org).order("id").range(a, b)),
      read((a, b) => supabase.from("rest_order_items").select("id,order_id,menu_item_id,name,quantity,unit_price").eq("org_id", org).order("id").range(a, b)),
      costVisible ? read((a, b) => supabase.from("rest_sale_costs").select("order_item_id,cost,revenue,covered").eq("org_id", org).order("id").range(a, b)) : Promise.resolve([]),
    ]);
    return { orders, items, costs };
  } });
  const today = new Date().toISOString().slice(0, 10);
  const [start, setStart] = useState(today.slice(0, 7) + "-01"), [end, setEnd] = useState(today), [search, setSearch] = useState(""), [sort, setSort] = useState("revenue");
  const [detail, setDetail] = useState<{ title: string; items: SalesItem[] } | null>(null);
  if (q.isPending) return <p className="py-6 text-muted-foreground">Carregando vendas e indicadores…</p>;
  if (q.error || !q.data) return <div className="space-y-3 py-6"><p className="text-destructive">Não foi possível carregar as vendas.</p><Button variant="outline" onClick={() => void q.refetch()}>Tentar novamente</Button></div>;
  const valid = !!start && !!end && start <= end;
  const summary = productPerformance(q.data.orders, q.data.items, q.data.costs, start, end);
  const rows = summary.products.filter(r => r.name.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR"))).sort((a, b) => sort === "quantity" ? b.quantity - a.quantity : sort === "margin" ? (b.margin ?? -Infinity) - (a.margin ?? -Infinity) : b.revenue - a.revenue);
  const covered = summary.coveredQuantity > 0;
  const allItems = summary.products.flatMap(p => p.items);
  const exportRows = rows.map(r => costVisible ? [r.name, r.quantity, r.revenue, r.coveredQuantity ? r.cost : "", r.margin ?? "", r.marginPercent ?? "", `${r.coveredQuantity}/${r.quantity}`] : [r.name, r.quantity, r.revenue]);
  const cards = [
    { title: "Vendas fechadas", value: money(summary.revenue), note: `${summary.closed.length} pedidos · ${summary.quantity} itens`, items: allItems },
    { title: "Ticket médio", value: money(summary.ticket), note: `${money(summary.revenue)} ÷ ${summary.closed.length} pedidos`, items: allItems },
    ...(costVisible ? [
      { title: "Custo dos insumos vendidos", value: covered ? money(summary.cost) : "Não calculado", note: `${summary.coveredQuantity} de ${summary.quantity} unidades com custo`, items: allItems.filter(i => q.data?.costs.some(c => c.order_item_id === i.id && c.covered)) },
      { title: "Margem sobre insumos", value: covered ? money(summary.margin) : "Não calculada", note: summary.marginPercent === null ? "Sem base percentual" : `${summary.marginPercent.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% · somente vendas com custo`, items: allItems.filter(i => q.data?.costs.some(c => c.order_item_id === i.id && c.covered)) },
    ] : []),
  ];
  return <section className="min-w-0 space-y-6 py-3">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Vendas por produto</h2><p className="text-sm text-muted-foreground">Pedidos fechados · {start.split("-").reverse().join("/")} a {end.split("-").reverse().join("/")}</p></div>{costVisible && <Button variant="outline" onClick={onStock}><Package className="h-4 w-4" />Compras e estoque</Button>}</header>
    <div className="flex flex-wrap items-end gap-3"><label className="grid gap-1 text-sm">Vendas de<Input type="date" value={start} onChange={e => setStart(e.target.value)} /></label><label className="grid gap-1 text-sm">Vendas até<Input type="date" value={end} onChange={e => setEnd(e.target.value)} /></label><Button variant="outline" onClick={() => { setStart(today); setEnd(today); }}>Hoje</Button><Button variant="outline" onClick={() => { setStart(today.slice(0, 7) + "-01"); setEnd(today); }}>Este mês</Button><Button variant="outline" size="icon" disabled={!valid} title="Exportar vendas por produto" aria-label="Exportar vendas por produto" onClick={() => downloadText(csv([costVisible ? ["Produto", "Quantidade", "Vendas (R$)", "Custo conhecido (R$)", "Margem (R$)", "Margem (%)", "Cobertura de custo"] : ["Produto", "Quantidade", "Vendas (R$)"], ...exportRows]), "contiva-vendas-produtos.csv")}><Download className="h-4 w-4" /></Button></div>
    {!valid ? <p className="text-sm text-destructive">Escolha um período válido.</p> : <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{cards.map(c => <Button key={c.title} variant="outline" className="h-auto min-h-36 min-w-0 flex-col rounded-2xl items-start justify-start gap-3 whitespace-normal p-4 text-left" onClick={() => setDetail({ title: c.title, items: c.items })}><span className="text-sm text-muted-foreground">{c.title}</span><strong className="break-words text-xl">{c.value}</strong><span className="text-xs text-muted-foreground">{c.note}</span></Button>)}</div>
      {costVisible && <div className="space-y-2 border-l-2 border-primary pl-4"><p className="text-sm text-muted-foreground">Custo preservado ao fechar o pedido; margem após insumos, antes de salários, aluguel, taxas e impostos. Não representa lucro líquido.</p>{summary.coveredQuantity < summary.quantity && <p className="text-sm text-destructive">Cobertura parcial: {summary.quantity - summary.coveredQuantity} unidades sem custo registrado; margem por produto indisponível quando falta custo.</p>}</div>}
      <div className="flex flex-wrap items-end justify-between gap-3"><Input className="sm:max-w-xs" aria-label="Buscar produto vendido" placeholder="Buscar produto" value={search} onChange={e => setSearch(e.target.value)} /><label className="grid gap-1 text-sm">Ordenar por<select className="h-10 rounded-md border border-input bg-background px-3 text-sm" value={sort} onChange={e => setSort(e.target.value)}><option value="revenue">Maior venda</option><option value="quantity">Mais vendidos</option>{costVisible && <option value="margin">Maior margem</option>}</select></label></div>
      <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left"><th className="p-3 pl-0">Produto</th><th className="p-3 text-right">Quantidade</th><th className="p-3 text-right">Vendas</th>{costVisible && <><th className="p-3 text-right">Custo conhecido</th><th className="p-3 text-right">Margem</th><th className="p-3 text-right">Margem %</th></>}<th className="p-3"><span className="sr-only">Detalhes</span></th></tr></thead><tbody>{rows.map(r => <tr key={r.id} className="border-b border-border"><th className="min-w-32 p-3 pl-0 text-left font-medium"><span className="break-words">{r.name}</span>{costVisible && !r.complete && <span className="block text-xs font-normal text-muted-foreground">Custo: {r.coveredQuantity}/{r.quantity} unidades</span>}</th><td className="p-3 text-right">{r.quantity}</td><td className="whitespace-nowrap p-3 text-right font-semibold">{money(r.revenue)}</td>{costVisible && <><td className="whitespace-nowrap p-3 text-right">{r.coveredQuantity ? money(r.cost) : "Não calculado"}</td><td className="whitespace-nowrap p-3 text-right">{r.margin === null ? "Não calculada" : money(r.margin)}</td><td className="p-3 text-right">{r.marginPercent === null ? "—" : `${r.marginPercent.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`}</td></>}<td className="p-3"><Button variant="ghost" size="icon" aria-label={`Detalhes de ${r.name}`} title="Ver vendas do produto" onClick={() => setDetail({ title: r.name, items: r.items })}><ArrowUpRight className="h-4 w-4" /></Button></td></tr>)}</tbody></table></div>{!rows.length && <p className="text-sm text-muted-foreground">Nenhuma venda encontrada neste período.</p>}
    </>}
    <Dialog open={detail !== null} onOpenChange={open => { if (!open) setDetail(null); }}><DialogContent className="max-h-[85vh] overflow-y-auto"><DialogHeader><DialogTitle>{detail?.title}</DialogTitle><DialogDescription>Itens dos pedidos fechados no período selecionado</DialogDescription></DialogHeader><div className="divide-y divide-border">{detail?.items.map(i => { const snapshot = q.data?.costs.find(c => c.order_item_id === i.id); return <div key={i.id} className="space-y-1 py-3"><div className="flex flex-wrap justify-between gap-2"><span className="break-words font-medium">{i.quantity} × {i.name}</span><strong>{money(i.quantity * i.unit_price)}</strong></div><p className="text-xs text-muted-foreground">Pedido #{i.order_id.slice(0, 8)}</p>{costVisible && <p className="text-sm text-muted-foreground">{snapshot?.covered ? `Custo ${money(snapshot.cost)} · margem ${money(snapshot.revenue - snapshot.cost)}` : "Custo não registrado"}</p>}</div>; })}{!detail?.items.length && <p className="py-4 text-sm text-muted-foreground">Nenhum item.</p>}</div></DialogContent></Dialog>
  </section>;
}