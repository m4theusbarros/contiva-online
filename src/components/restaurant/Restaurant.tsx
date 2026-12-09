import { ManagementReport } from "@/components/ManagementReport";
import { DueAlerts } from "@/components/BusinessCashflow";
import { Suspense, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { UtensilsCrossed, Plus, Pencil, X, Check, LayoutGrid, Receipt, BookOpen, BarChart3, Wallet, Package, Building2, CircleUser, Menu as MenuIcon, Tags, TrendingUp, Target, Users } from "lucide-react";
import { CompanyBrand, ContivaSignature } from "@/components/CompanyBrand";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BusinessDashboard } from "@/components/BusinessDashboard";
import { BusinessCashflow } from "@/components/BusinessCashflow";
import { CompanyLedger } from "@/components/CompanyLedger";
import { can } from "@/lib/permissions";
import { ServiceTopbar } from "@/components/ServiceTopbar";
const TAB_TITLES: Record<string, string> = { painel: "Visão geral", pedidos: "Pedidos", mesas: "Mesas", cardapio: "Cardápio", estoque: "Estoque e custos", precificacao: "Precificação", indicadores: "Indicadores", metas: "Metas", relatorios: "Relatórios", "painel-financeiro": "Painel financeiro", caixa: "Fluxo de caixa", contas: "Contas e contatos" };
import { useMyPerms } from "@/lib/use-permissions";
import { Inventory } from "./Inventory";
import { DirectStock } from "./DirectStock";
import { RecipeSection, type RecipeDraftLine } from "./RecipeSection";
import { StockAttention } from "./StockAttention";
import { SalesOverview } from "./SalesOverview";
import { SalesPerformance } from "./SalesPerformance";
import { Pricing } from "./Pricing";
import { RestaurantReport } from "./RestaurantReport";
import { RestaurantIndicators } from "./RestaurantIndicators";
import { BusinessTrends } from "@/components/BusinessTrends";
import { Goals, GoalsSummary } from "@/components/Goals";
import { restaurantCostVisible } from "@/lib/restaurant-performance";
import { ORDER_STATUS, orderTotal, restaurantMoney as money, restaurantPermissions, validWeight, weightTotal, itemAmountLabel, canEditRestaurantOrder, canRemoveClosedOrder } from "@/lib/restaurant";
import { csv, downloadText, printRows, splitBill } from "@/lib/exports";
import type { Database } from "@/integrations/supabase/types";
import { orderStockShortages } from "@/lib/inventory";

type Menu = Database["public"]["Tables"]["rest_menu_items"]["Row"];
type Table = Database["public"]["Tables"]["rest_tables"]["Row"];
type Order = Database["public"]["Tables"]["rest_orders"]["Row"];
type Item = Database["public"]["Tables"]["rest_order_items"]["Row"];
type Recipe = Pick<Database["public"]["Tables"]["rest_recipes"]["Row"], "id" | "menu_item_id" | "yield_quantity" | "instructions">;
type RecipeLine = Pick<Database["public"]["Tables"]["rest_recipe_lines"]["Row"], "recipe_id" | "ingredient_id" | "quantity" | "unit">;
type Ingredient = Pick<Database["public"]["Tables"]["rest_ingredients"]["Row"], "id" | "name" | "unit" | "stock" | "average_cost" | "active">;
type Data = { name: string; role: string | null; menu: Menu[]; tables: Table[]; orders: Order[]; items: Item[]; recipes: Recipe[]; lines: RecipeLine[]; ingredients: Ingredient[] };
type Props = { org: string; data: Data; refresh: () => Promise<unknown> };
const Field = ({ label, children }: { label: string; children: ReactNode }) => <label className="grid min-w-0 gap-1 text-sm font-medium">{label}{children}</label>;
const selectClass = "h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm";
function message(error: { message?: string; code?: string }) {
  const text = error.message ?? "";
  if (error.code === "23505") return "Essa mesa já está cadastrada ou possui um pedido ativo.";
  if (text.includes("forbidden") || error.code === "42501") return "Seu papel não permite essa ação.";
  if (text.includes("insufficient_stock")) { const name = text.split("insufficient_stock:")[1]?.trim(); return `Estoque insuficiente${name ? ` de ${name}` : ""}. Registre a reposição em Estoque e custos antes de confirmar.`; }
  if (text.includes("invalid_status")) return "O pedido mudou. Atualize a página antes de continuar.";
  if (text.includes("invalid_weight")) return "Informe o peso líquido em kg, com até três casas decimais.";
  if (text.includes("unavailable_item")) return "Um item não está mais disponível no cardápio.";
  return "Não foi possível salvar. Confira os campos e tente novamente.";
}
function useSave(refresh: Props["refresh"]) {
  const [busy, setBusy] = useState(false);
  const save = async (action: () => PromiseLike<{ error: { message?: string; code?: string } | null }>, done?: () => void) => {
    if (busy) return;
    setBusy(true);
    try { const result = await action(); if (result.error) { toast.error(message(result.error)); return; } done?.(); await refresh(); toast.success("Salvo com sucesso."); }
    catch { toast.error("Não foi possível salvar. Tente novamente."); }
    finally { setBusy(false); }
  };
  return { busy, save };
}
export function Restaurant({ org }: { org: string }) {
  const qc = useQueryClient();
  const [tab, setTab] = useState("painel");
  const [mobileOpen, setMobileOpen] = useState(false);
  const perms = useMyPerms(org);
  const q = useQuery({ queryKey: ["restaurant", org], queryFn: async (): Promise<Data> => {
    const [company, role, menu, tables, orders, items, recipes, lines, ingredients] = await Promise.all([
      supabase.from("organizations").select("name,kind").eq("id", org).single(),
      supabase.rpc("org_role_of", { _org: org }),
      supabase.from("rest_menu_items").select("*").eq("org_id", org).order("name"),
      supabase.from("rest_tables").select("*").eq("org_id", org).order("name"),
      supabase.from("rest_orders").select("*").eq("org_id", org).order("created_at", { ascending: false }),
      supabase.from("rest_order_items").select("*").eq("org_id", org),
      supabase.from("rest_recipes").select("id,menu_item_id,yield_quantity,instructions").eq("org_id", org),
      supabase.from("rest_recipe_lines").select("recipe_id,ingredient_id,quantity,unit").eq("org_id", org),
      supabase.from("rest_ingredients").select("id,name,unit,stock,average_cost,active").eq("org_id", org),
    ]);
    for (const result of [company, role, menu, tables, orders, items, recipes, lines, ingredients]) if (result.error) throw result.error;
    if (!company.data || company.data.kind !== "restaurant" || !role.data) throw new Error("forbidden");
    return { name: company.data.name, role: role.data, menu: menu.data ?? [], tables: tables.data ?? [], orders: orders.data ?? [], items: items.data ?? [], recipes: recipes.data ?? [], lines: lines.data ?? [], ingredients: ingredients.data ?? [] };
  } });
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ["restaurant", org] }),qc.invalidateQueries({queryKey:["stock-attention",org]}),qc.invalidateQueries({queryKey:["business-cashflow",org]}),qc.invalidateQueries({queryKey:["inventory",org]}), qc.invalidateQueries({ predicate: query => query.queryKey.includes(org) })]);
  if (q.isLoading) return <main className="p-6 text-muted-foreground">Carregando Restaurante…</main>;
  if (!q.data || q.error) return <main className="space-y-4 p-6"><p className="text-destructive">Não foi possível abrir este restaurante. Confira seu acesso à empresa.</p><Button onClick={() => void q.refetch()}>Tentar novamente</Button><Button asChild variant="outline"><Link to="/empresas" search={{ tipo: "restaurant" }}>Meus restaurantes</Link></Button></main>;
  const props = { org, data: q.data, refresh };
  const see = (area: string) => can(perms, area);
  const finance = restaurantCostVisible(q.data.role), manage = q.data.role === "owner" || q.data.role === "manager";
  return <main className="business-surface">
    <Tabs value={tab} onValueChange={value => { setTab(value); setMobileOpen(false); }} className="biz-layout"><aside className={`biz-side${mobileOpen ? " is-open" : ""}`}><CompanyBrand org={org} name={q.data.name} service="Restaurante" /><Button type="button" variant="ghost" className="biz-mobile-toggle" aria-expanded={mobileOpen} aria-label={mobileOpen ? "Fechar menu" : "Abrir menu"} onClick={() => setMobileOpen(!mobileOpen)}>{mobileOpen ? <X /> : <MenuIcon />}Menu</Button><p className="biz-section">Operação</p><TabsList className="biz-nav"><TabsTrigger value="painel"><LayoutGrid className="h-4 w-4" />Visão geral</TabsTrigger>{see("pedidos") && <TabsTrigger value="pedidos"><Receipt className="h-4 w-4" />Pedidos</TabsTrigger>}{see("cardapio") && <TabsTrigger value="mesas"><UtensilsCrossed className="h-4 w-4" />Mesas</TabsTrigger>}{see("cardapio") && <TabsTrigger value="cardapio"><BookOpen className="h-4 w-4" />Cardápio</TabsTrigger>}{see("estoque") && <TabsTrigger value="estoque"><Package className="h-4 w-4" />Estoque e custos</TabsTrigger>}{finance && see("cardapio") && <TabsTrigger value="precificacao"><Tags className="h-4 w-4" />Precificação</TabsTrigger>}</TabsList><p className="biz-section">Financeiro</p><TabsList className="biz-nav">{see("relatorios") && <TabsTrigger value="indicadores"><TrendingUp className="h-4 w-4" />Indicadores</TabsTrigger>}{finance && see("metas") && <TabsTrigger value="metas"><Target className="h-4 w-4" />Metas</TabsTrigger>}{see("relatorios") && <TabsTrigger value="relatorios"><BarChart3 className="h-4 w-4" />Relatórios</TabsTrigger>}{see("financeiro") && <TabsTrigger value="painel-financeiro"><BarChart3 className="h-4 w-4" />Painel financeiro</TabsTrigger>}{see("financeiro") && <TabsTrigger value="caixa"><Wallet className="h-4 w-4" />Fluxo de caixa</TabsTrigger>}{see("financeiro") && <TabsTrigger value="contas"><Wallet className="h-4 w-4" />Contas e contatos</TabsTrigger>}</TabsList><p className="biz-section">Ajustes</p><div className="biz-side-links"><Link to="/empresas" search={{ tipo: "restaurant" }}><Building2 className="h-4 w-4" />Meus restaurantes</Link>{manage && <Link to="/equipe/$orgId" params={{ orgId: org }}><Users className="h-4 w-4" />Equipe e permissões</Link>}<Link to="/conta"><CircleUser className="h-4 w-4" />Minha conta</Link></div><ContivaSignature /></aside><div className="biz-content"><ServiceTopbar service="restaurant" title={TAB_TITLES[tab] ?? q.data.name} pending={see("pedidos") ? q.data.orders.filter(o => !["closed", "cancelled"].includes(o.status)).length : 0} pendingLabel="Pedidos em andamento" onPending={() => setTab("pedidos")} action={see("pedidos") && can(perms, "pedidos", "create") ? { label: "Novo pedido", onClick: () => setTab("pedidos") } : undefined} /><TabsContent value="painel"><DueAlerts org={org} service="restaurant" onAccounts={()=>setTab("contas")} /><StockAttention org={org} onOpen={()=>setTab("estoque")} />{finance && see("metas") && <GoalsSummary org={org} service="restaurant" onOpen={()=>setTab("metas")} />}<SalesOverview orders={q.data.orders} items={q.data.items} /><section className="space-y-6 py-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Hoje no restaurante</h2><p className="text-sm text-muted-foreground">{new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</p></div><Button onClick={() => setTab("pedidos")}><Plus className="h-4 w-4" />Novo pedido</Button></div><div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[["Pedidos em andamento", q.data.orders.filter(o => !["closed", "cancelled"].includes(o.status)).length, "pedidos"], ["Em preparo", q.data.orders.filter(o => o.status === "preparing").length, "pedidos"], ["Prontos para servir", q.data.orders.filter(o => o.status === "ready").length, "pedidos"], ["Mesas em atendimento", new Set(q.data.orders.filter(o => o.table_id && !["closed", "cancelled"].includes(o.status)).map(o => o.table_id)).size, "mesas"]].map(([label,value,target]) => <Button key={String(label)} variant="outline" className="h-auto flex-col items-start gap-3 whitespace-normal p-4 text-left" onClick={() => setTab(String(target))}><span className="text-sm text-muted-foreground">{label}</span><strong className="text-3xl">{value}</strong></Button>)}</div><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setTab("mesas")}>Mesas e balcão</Button><Button variant="outline" onClick={() => setTab("cardapio")}>Organizar cardápio</Button><Button variant="outline" onClick={() => setTab("relatorios")}>Relatório de vendas</Button><Button variant="outline" asChild><Link to="/conta">Minha conta</Link></Button></div><div className="border-t border-border pt-5"><h3 className="mb-4 font-semibold">Pedidos em andamento</h3>{q.data.orders.filter(o => !["closed", "cancelled"].includes(o.status)).length === 0 ? <p className="text-sm text-muted-foreground">Nenhum pedido em andamento.</p> : <ul className="divide-y divide-border">{q.data.orders.filter(o => !["closed", "cancelled"].includes(o.status)).slice(0,8).map(o => <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-medium">{o.table_id ? q.data?.tables.find(t => t.id === o.table_id)?.name ?? "Mesa" : "Balcão"} · {o.customer || "Cliente"}</p><p className="text-sm text-muted-foreground">{ORDER_STATUS[o.status]}</p></div><Button variant="outline" onClick={() => setTab("pedidos")}>{money(orderTotal(q.data?.items.filter(i => i.order_id === o.id) ?? []))} · Abrir</Button></li>)}</ul>}</div></section></TabsContent><TabsContent value="pedidos"><Orders {...props} /></TabsContent><TabsContent value="mesas"><Tables {...props} /></TabsContent><TabsContent value="cardapio"><MenuItems {...props} /></TabsContent><TabsContent value="relatorios">{finance && <RestaurantReport org={org} role={q.data.role} name={q.data.name} />}<Suspense fallback={<p className="text-sm text-muted-foreground">Carregando relatório…</p>}><ManagementReport org={org} service="restaurant" name={q.data.name} /></Suspense><SalesPerformance org={org} role={q.data.role} onStock={()=>setTab("estoque")} /></TabsContent><TabsContent value="painel-financeiro"><BusinessDashboard org={org} service="restaurant" onCashflow={()=>setTab("caixa")} /></TabsContent><TabsContent value="caixa"><BusinessCashflow org={org} service="restaurant" onAccounts={()=>setTab("contas")} /></TabsContent><TabsContent value="contas"><CompanyLedger org={org} /></TabsContent><TabsContent value="estoque"><Inventory org={org} role={q.data.role} /></TabsContent>{finance && <TabsContent value="precificacao"><Pricing org={org} role={q.data.role} menu={q.data.menu} recipes={q.data.recipes} lines={q.data.lines} ingredients={q.data.ingredients} refresh={refresh} onMenu={()=>setTab("cardapio")} /></TabsContent>}<TabsContent value="indicadores">{finance && <BusinessTrends org={org} service="restaurant" countLabel="Pedidos fechados" />}<RestaurantIndicators org={org} role={q.data.role} /></TabsContent>{finance && <TabsContent value="metas"><Goals org={org} service="restaurant" canManage={manage} /></TabsContent>}</div></Tabs>
  </main>;
}
function MenuItems({ org, data, refresh }: Props) {
  const empty = { name: "", category: "", description: "", price: "", available: true, sale_unit: "un" };
  const [form, set] = useState(empty); const [id, setId] = useState<string | null>(null); const [search, setSearch] = useState(""); const [lines, setLines] = useState<RecipeDraftLine[]>([]); const qc = useQueryClient();
  const recipe = id ? data.recipes.find(r => r.menu_item_id === id) : undefined;
  const { busy, save } = useSave(refresh); const manage = restaurantPermissions(data.role).manage;
  return <div className="space-y-5">
    {manage && <form className="grid gap-3 border-b border-border py-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); const row = { ...form, category: form.category.trim() || "Geral", name: form.name.trim(), price: Number(form.price) }; if (lines.some(l => !(l.quantity > 0))) { toast.error("Informe a quantidade de cada ingrediente."); return; }
      if (recipe && !lines.length) { toast.error("Mantenha ao menos um ingrediente na ficha técnica deste produto."); return; }
      void save(async () => {
        let itemId = id;
        if (id) { const r = await supabase.from("rest_menu_items").update(row).eq("id", id).eq("org_id", org); if (r.error) return r; }
        else { const r = await supabase.from("rest_menu_items").insert({ ...row, org_id: org }).select("id").single(); if (r.error) return r; itemId = r.data.id; }
        if (itemId && lines.length) { const r = await supabase.rpc("rest_save_recipe", { _org: org, _menu: itemId, _yield: Number(recipe?.yield_quantity ?? 1), _instructions: recipe?.instructions ?? "", _lines: lines }); if (r.error) return r; }
        return { error: null };
      }, () => { set(empty); setId(null); setLines([]); void qc.invalidateQueries({ queryKey: ["inventory", org] }); }); }}>
      <h2 className="font-semibold sm:col-span-2">{id ? "Editar item" : "Novo item do cardápio"}</h2>
      <Field label="Nome"><Input required maxLength={120} value={form.name} onChange={(e) => set({ ...form, name: e.target.value })} /></Field>
      <Field label="Categoria"><Input maxLength={80} placeholder="Pratos, bebidas…" value={form.category} onChange={(e) => set({ ...form, category: e.target.value })} /></Field>
      <Field label="Venda por"><select aria-label="Venda por" className={selectClass} value={form.sale_unit} onChange={e => set({ ...form, sale_unit: e.target.value })}><option value="un">Unidade</option><option value="kg">Peso (kg)</option></select></Field>
      <Field label={form.sale_unit === "kg" ? "Preço por kg (R$)" : "Preço (R$)"}><Input required type="number" min="0" max="99999999" step="0.01" value={form.price} onChange={(e) => set({ ...form, price: e.target.value })} /></Field>
      <Field label="Descrição"><Input maxLength={1000} value={form.description} onChange={(e) => set({ ...form, description: e.target.value })} /></Field>
      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={form.available} onChange={(e) => set({ ...form, available: e.target.checked })} /> Disponível para pedidos</label>
      <RecipeSection ingredients={data.ingredients} lines={lines} onChange={setLines} price={Number(form.price) || 0} yieldQuantity={Number(recipe?.yield_quantity ?? 1)} saleUnit={form.sale_unit} />
      <div className="flex gap-2 sm:col-span-2"><Button disabled={busy} type="submit"><Check size={16} /> Salvar item</Button>{id && <Button variant="outline" type="button" onClick={() => { setId(null); set(empty); setLines([]); }}>Cancelar edição</Button>}</div>
    </form>}
    {manage && <DirectStock org={org} menu={data.menu}/>}
    <Input aria-label="Buscar no cardápio" placeholder="Buscar nome ou categoria" value={search} onChange={(e) => setSearch(e.target.value)} />
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{data.menu.filter((m) => `${m.name} ${m.category}`.toLowerCase().includes(search.toLowerCase())).map((m) => <article key={m.id} className="rounded-lg border border-border p-4"><p className="text-xs text-muted-foreground">{m.category} · {m.available ? "Disponível" : "Indisponível"}</p><h3 className="mt-1 break-words font-semibold">{m.name}</h3><p className="mt-1 break-words text-sm text-muted-foreground">{m.description}</p><div className="mt-3 flex items-center justify-between"><strong>{money(m.price)}{m.sale_unit === "kg" ? "/kg" : ""}</strong>{manage && <Button size="icon" variant="outline" aria-label={`Editar ${m.name}`} title="Editar item" onClick={() => { const r = data.recipes.find(x => x.menu_item_id === m.id); setLines(r ? data.lines.filter(l => l.recipe_id === r.id).map(l => ({ ingredient_id: l.ingredient_id, quantity: Number(l.quantity), unit: l.unit || data.ingredients.find(i => i.id === l.ingredient_id)?.unit || "un" })) : []); setId(m.id); set({ name: m.name, category: m.category, description: m.description, price: String(m.price), available: m.available, sale_unit: m.sale_unit }); }}><Pencil size={16} /></Button>}</div></article>)}</div>
    {!data.menu.length && <p className="py-6 text-muted-foreground">Nenhum item cadastrado.</p>}
  </div>;
}
function Tables({ org, data, refresh }: Props) {
  const [name, setName] = useState(""); const [seats, setSeats] = useState(2); const [active, setActive] = useState(true); const [id, setId] = useState<string | null>(null);
  const { busy, save } = useSave(refresh); const manage = restaurantPermissions(data.role).manage;
  return <div className="space-y-5">{manage && <form className="flex flex-wrap items-end gap-3 border-b border-border py-4" onSubmit={(e) => { e.preventDefault(); const row = { name: name.trim(), seats, active }; void save(() => id ? supabase.from("rest_tables").update(row).eq("org_id", org).eq("id", id) : supabase.from("rest_tables").insert({ ...row, org_id: org }), () => { setId(null); setName(""); setSeats(2); setActive(true); }); }}>
    <Field label="Nome da mesa"><Input required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></Field><Field label="Lugares"><Input required type="number" min="1" max="100" value={seats} onChange={(e) => setSeats(Number(e.target.value))} /></Field><label className="flex items-center gap-2 py-2 text-sm"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Ativa</label><Button disabled={busy}><Check size={16} /> Salvar mesa</Button>{id && <Button type="button" variant="outline" onClick={() => { setId(null); setName(""); }}>Cancelar edição</Button>}
    </form>}
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{data.tables.map((table) => { const order = data.orders.find((o) => o.table_id === table.id && !["closed", "cancelled"].includes(o.status)); return <article key={table.id} className="rounded-lg border border-border p-4"><div className="flex items-start justify-between gap-2"><h2 className="break-words font-semibold">{table.name}</h2>{manage && <Button variant="ghost" size="icon" aria-label={`Editar ${table.name}`} title="Editar mesa" onClick={() => { setId(table.id); setName(table.name); setSeats(table.seats); setActive(table.active); }}><Pencil size={16} /></Button>}</div><p className="text-sm text-muted-foreground">{table.seats} lugares</p><p className="mt-3 font-medium text-primary">{order ? `Ocupada · ${ORDER_STATUS[order.status]}` : table.active ? "Livre" : "Inativa"}</p>{order && <p className="mt-1 text-sm">{money(orderTotal(data.items.filter((i) => i.order_id === order.id)))}</p>}</article>; })}</div>
    {!data.tables.length && <p className="py-6 text-muted-foreground">Nenhuma mesa cadastrada.</p>}
  </div>;
}
function Orders(props: Props) {
  const { org, data, refresh } = props; const permissions = restaurantPermissions(data.role); const { busy, save } = useSave(refresh);
  const [open, setOpen] = useState(false); const [table, setTable] = useState(""); const [customer, setCustomer] = useState(""); const [notes, setNotes] = useState(""); const [menu, setMenu] = useState(""); const [quantity, setQuantity] = useState(1); const [cart, setCart] = useState<{ menu_item_id: string; quantity: number; notes: string; weight_kg?: number }[]>([]); const [filter, setFilter] = useState("active");
  const available = data.menu.filter((m) => m.available);
  const weighted = available.find(m => m.id === menu)?.sale_unit === "kg";
  const validAmount = weighted ? validWeight(quantity) : Number.isInteger(quantity) && quantity >= 1 && quantity <= 999;
  const cartTotal = cart.reduce((sum, i) => { const price = data.menu.find(m => m.id === i.menu_item_id)?.price ?? 0; return sum + (i.weight_kg != null ? weightTotal(price, i.weight_kg) : price * i.quantity); }, 0);
  const activeOrders = data.orders.filter((o) => !["closed", "cancelled"].includes(o.status));
  const visible = data.orders.filter((o) => filter === "all" || (filter === "active" ? !["closed", "cancelled"].includes(o.status) : o.status === filter));
  return <div className="space-y-5"><div className="flex flex-wrap items-center justify-between gap-3 pt-3"><h2 className="font-semibold">{activeOrders.length} pedidos ativos</h2>{permissions.operate && <Button onClick={() => setOpen(!open)}><Plus size={16} /> Novo pedido</Button>}</div>
    {open && permissions.operate && <form className="grid gap-3 border-y border-border py-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (!cart.length) { toast.error("Adicione um item ao pedido."); return; } void save(() => supabase.rpc("rest_create_order", { _org: org, _table: table || "00000000-0000-0000-0000-000000000000", _customer: customer, _notes: notes, _items: cart }), () => { setOpen(false); setCart([]); setCustomer(""); setNotes(""); setTable(""); }); }}>
      <Field label="Mesa"><select className={selectClass} value={table} onChange={(e) => setTable(e.target.value)}><option value="">Balcão / sem mesa</option>{data.tables.filter((t) => t.active && !activeOrders.some((o) => o.table_id === t.id)).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
      <Field label="Cliente"><Input maxLength={120} value={customer} onChange={(e) => setCustomer(e.target.value)} /></Field>
      <Field label="Item"><select aria-label="Item" className={selectClass} value={menu} onChange={(e) => { setMenu(e.target.value); setQuantity(data.menu.find(m => m.id === e.target.value)?.sale_unit === "kg" ? 0.1 : 1); }}><option value="">Selecione um item</option>{available.map((m) => <option key={m.id} value={m.id}>{m.name} · {money(m.price)}{m.sale_unit === "kg" ? "/kg" : ""}</option>)}</select></Field>
      <div className="flex items-end gap-2"><Field label={weighted ? "Peso líquido (kg)" : "Quantidade"}><Input type="number" min={weighted ? "0.001" : "1"} step={weighted ? "0.001" : "1"} max="999" value={quantity || ""} onChange={(e) => setQuantity(Number(e.target.value))} /></Field><Button type="button" variant="outline" disabled={!menu || !validAmount} onClick={() => { const previous = cart.find((i) => i.menu_item_id === menu); const count = weighted ? Math.round(((previous?.weight_kg ?? 0) + quantity) * 1000) / 1000 : (previous?.quantity ?? 0) + quantity; if (count > 999) return; setCart([...cart.filter((i) => i.menu_item_id !== menu), { menu_item_id: menu, quantity: weighted ? 1 : count, notes: previous?.notes ?? "", ...(weighted ? { weight_kg: count } : {}) }]); }}>Adicionar</Button></div>
      {weighted && <p className="text-sm font-medium sm:col-span-2">Total do prato: {money(weightTotal(available.find(m => m.id === menu)?.price ?? 0, quantity))}</p>}
      <div className="space-y-2 sm:col-span-2">{cart.map((i) => <div className="flex flex-wrap items-center gap-2 border-b border-border py-2" key={i.menu_item_id}><span className="flex-1 text-sm">{itemAmountLabel(i)} × {data.menu.find((m) => m.id === i.menu_item_id)?.name}</span><Input className="w-full sm:w-64" aria-label={`Observação ${data.menu.find((m) => m.id === i.menu_item_id)?.name}`} placeholder="Sem cebola, bem passado…" maxLength={500} value={i.notes} onChange={(e) => setCart(cart.map((x) => x.menu_item_id === i.menu_item_id ? { ...x, notes: e.target.value } : x))} /><Button type="button" variant="ghost" size="icon" aria-label="Remover item" onClick={() => setCart(cart.filter((x) => x.menu_item_id !== i.menu_item_id))}><X size={16} /></Button></div>)}</div>
      <p className="font-semibold sm:col-span-2">Total do pedido: {money(cartTotal)}</p>
      <Field label="Observações do pedido"><Input maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field><div className="flex items-end gap-2"><Button disabled={busy || !cart.length}>Abrir pedido</Button><Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button></div>
    </form>}
    <select aria-label="Filtrar pedidos" className={`${selectClass} sm:max-w-xs`} value={filter} onChange={(e) => setFilter(e.target.value)}><option value="active">Pedidos ativos</option><option value="all">Todos os pedidos</option>{Object.entries(ORDER_STATUS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
    <div className="grid gap-4 lg:grid-cols-2">{visible.map((o) => <OrderDetail key={o.id} order={o} {...props} />)}</div>{!visible.length && <p className="py-6 text-muted-foreground">Nenhum pedido neste filtro.</p>}
  </div>;
}
function OrderDetail({ order, data, refresh }: Props & { order: Order }) {
  const permissions = restaurantPermissions(data.role); const { busy, save } = useSave(refresh); const items = data.items.filter((i) => i.order_id === order.id);
  const perms = useMyPerms(order.org_id);
  const [menu, setMenu] = useState(""); const [quantity, setQuantity] = useState(1); const [notes, setNotes] = useState("");
  const [people, setPeople] = useState(1);
  const [editOpen, setEditOpen] = useState(false);
  const chosen = items.find(i => i.menu_item_id === menu);
  const weighted = chosen ? chosen.weight_kg != null : data.menu.find(m => m.id === menu)?.sale_unit === "kg";
  const validAmount = weighted ? validWeight(quantity) : Number.isInteger(quantity) && quantity >= 1 && quantity <= 999;
  const previewPrice = weighted ? weightTotal(chosen?.price_per_kg ?? data.menu.find(m => m.id === menu)?.price ?? 0, quantity) : (chosen?.unit_price ?? data.menu.find(m => m.id === menu)?.price ?? 0) * quantity;
  const next: Record<string, string> = { open: "preparing", preparing: "ready", ready: "served", served: "closed" };
  const nextStatus = next[order.status]; const editable = can(perms, "pedidos", "edit") && canEditRestaurantOrder(data.role, order.status);
  const confirmed = !["open", "cancelled"].includes(order.status);
  const advance = () => {
    if (!nextStatus) return;
    if (nextStatus === "preparing") {
      const shortages = orderStockShortages(items, data.recipes, data.lines, data.ingredients);
      if (shortages.length) { window.alert(`Estoque insuficiente para confirmar este pedido:\n${shortages.map(s => `• ${s.name}: precisa ${s.needed.toLocaleString("pt-BR", { maximumFractionDigits: 4 })} ${s.unit}, disponível ${s.stock.toLocaleString("pt-BR", { maximumFractionDigits: 4 })} ${s.unit}`).join("\n")}\n\nRegistre a reposição em Estoque e custos.`); return; }
      if (!window.confirm("Confirmar o pedido e enviar para preparo? Os ingredientes das fichas técnicas sairão do estoque.")) return;
    }
    if (nextStatus === "closed" && !window.confirm("Fechar este pedido e liberar a mesa?")) return;
    void save(() => supabase.rpc("rest_order_status", { _order: order.id, _status: nextStatus }));
  };
  return <article className="min-w-0 rounded-lg border border-border p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="break-words font-bold">{data.tables.find((t) => t.id === order.table_id)?.name ?? "Balcão"}{order.customer && ` · ${order.customer}`}</h3><p className="mt-1 text-xs text-muted-foreground">#{order.id.slice(0, 8)} · {new Date(order.created_at).toLocaleString("pt-BR")}</p></div><span className="text-sm font-semibold text-primary">{ORDER_STATUS[order.status]}</span></div>
    <ul className="my-4 divide-y divide-border">{items.map((i) => <li key={i.id} className="py-2"><div className="flex items-start justify-between gap-3 text-sm"><span className="min-w-0 flex-1 break-words">{itemAmountLabel(i)} × {i.name}</span><span className="shrink-0">{money(i.quantity * i.unit_price)}</span>{editable && <Button size="icon" variant="ghost" aria-label={`Editar ${i.name} no pedido`} title="Editar item" onClick={() => { setEditOpen(true); setMenu(i.menu_item_id); setQuantity(i.weight_kg ?? i.quantity); setNotes(i.notes); }}><Pencil size={14} /></Button>}</div>{i.notes && <p className="break-words text-xs text-muted-foreground">{i.notes}</p>}</li>)}</ul>
    {order.notes && <p className="mb-3 break-words text-sm text-muted-foreground">{order.notes}</p>}<p className="flex justify-between border-t border-border pt-3 font-bold"><span>Total</span><span>{money(orderTotal(items))}</span></p>
    <div className="mt-4 flex flex-wrap items-end gap-2"><Button variant="outline" onClick={() => { try { printRows(`Contiva · Cozinha · ${data.tables.find(t => t.id === order.table_id)?.name ?? "Balcão"} · #${order.id.slice(0,8)}`, ["Quantidade", "Item", "Observação"], [...items.map(i => [itemAmountLabel(i), i.name, i.notes]), ["", "Observações do pedido", order.notes]]); } catch { toast.error("Permita a janela de impressão."); } }}>Imprimir para cozinha</Button><Field label="Pessoas"><Input type="number" min="1" max="100" className="w-24" value={people} onChange={e => setPeople(Math.max(1, Math.min(100, Math.trunc(Number(e.target.value)) || 1)))} /></Field></div><p className="mt-2 text-sm text-muted-foreground">Divisão: {splitBill(orderTotal(items), people).map((v,i) => `${i+1}: ${money(v)}`).join(" · ")}</p><p className="text-xs text-muted-foreground">Simulação de divisão; não registra recebimento.</p>
    {editable && <Button className="mt-4" variant="outline" onClick={() => { if (!editOpen) { const first = items[0]; if (first) { setMenu(first.menu_item_id); setQuantity(first.weight_kg ?? first.quantity); setNotes(first.notes); } } setEditOpen(!editOpen); }}><Pencil size={16} />{editOpen ? "Fechar edição" : order.status === "closed" ? "Editar pedido fechado" : "Editar pedido"}</Button>}
    {editable && editOpen && <form className="mt-4 grid gap-2" onSubmit={(e) => { e.preventDefault(); void save(() => supabase.rpc("rest_save_order_item", { _order: order.id, _menu: menu, _quantity: weighted ? 1 : quantity, _notes: notes, ...(weighted ? { _weight: quantity } : {}) }), () => { setMenu(""); setQuantity(1); setNotes(""); }); }}><select required aria-label={`Item do pedido ${order.id.slice(0, 8)}`} className={selectClass} value={menu} onChange={(e) => { const item = items.find((i) => i.menu_item_id === e.target.value); setMenu(e.target.value); setQuantity(item?.weight_kg ?? item?.quantity ?? (data.menu.find(m => m.id === e.target.value)?.sale_unit === "kg" ? 0.1 : 1)); setNotes(item?.notes ?? ""); }}><option value="">Adicionar / editar item</option>{data.menu.filter((m) => m.available || items.some(i => i.menu_item_id === m.id)).map((m) => <option key={m.id} value={m.id}>{items.find(i => i.menu_item_id === m.id)?.name ?? m.name}</option>)}</select><div className="flex gap-2"><Input aria-label={weighted ? "Peso líquido total (kg)" : "Quantidade total do item"} required type="number" min={weighted ? "0.001" : "1"} step={weighted ? "0.001" : "1"} max="999" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} /><Input aria-label="Observação do item" maxLength={500} placeholder="Observação" value={notes} onChange={(e) => setNotes(e.target.value)} /></div><p className="text-sm font-medium">{weighted ? "Peso líquido (kg) · " : ""}Total do item: {money(previewPrice)}</p><Button disabled={busy || !menu || !validAmount} variant="outline"><Check size={16} /> Salvar item no pedido</Button>{confirmed && <p className="text-xs text-muted-foreground">{order.status === "closed" ? "A correção atualiza estoque e totais, preservando o preço registrado, a data de fechamento e o histórico." : "Pedido confirmado: mudar a quantidade ajusta o estoque automaticamente."}</p>}</form>}
    <div className="mt-4 flex flex-wrap gap-2">{nextStatus && (nextStatus === "closed" ? permissions.close : permissions.operate) && <Button disabled={busy} onClick={advance}>{nextStatus === "closed" ? "Fechar pedido" : nextStatus === "preparing" ? "Confirmar e enviar para preparo" : `Marcar: ${ORDER_STATUS[nextStatus]}`}</Button>}{permissions.manage && !["closed", "cancelled"].includes(order.status) && <Button variant="outline" disabled={busy} onClick={() => { if (window.confirm(confirmed ? "Cancelar este pedido? Os ingredientes já baixados voltarão ao estoque e o histórico será preservado." : "Cancelar este pedido? O histórico será preservado.")) void save(() => supabase.rpc("rest_order_status", { _order: order.id, _status: "cancelled" })); }}>Cancelar pedido</Button>}{canRemoveClosedOrder(data.role, order.status) && can(perms, "pedidos", "delete") && can(perms, "pedidos", "edit") && <Button variant="destructive" disabled={busy} onClick={() => { if (window.confirm("Excluir este pedido fechado? A venda sairá do caixa e dos relatórios, os ingredientes voltarão ao estoque e o pedido ficará como cancelado no histórico.")) void save(() => supabase.rpc("rest_remove_closed_order", { _order: order.id })); }}>Excluir pedido</Button>}</div>
  </article>;
}
