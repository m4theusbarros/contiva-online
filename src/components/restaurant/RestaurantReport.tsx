import { useQuery } from "@tanstack/react-query";
import { ReportBuilder } from "@/components/ReportBuilder";
import { restSettingsOptions } from "./Pricing";
import { indicatorsOptions, performanceOptions } from "./queries";
import { money, percent } from "@/lib/report-content";
import { cmvByMonth, cmvPeriod, serviceTimes } from "@/lib/restaurant-insights";
import { productPerformance, restaurantCostVisible } from "@/lib/restaurant-performance";
import type { ReportSection } from "@/lib/report-pdf";

const mins = (n: number | null) => n === null ? "Sem dados" : n >= 60 ? `${Math.floor(n / 60)} h ${Math.round(n % 60)} min` : `${n.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} min`;
const tag = (m: string) => `${["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"][Number(m.slice(5)) - 1]}/${m.slice(2, 4)}`;

export function RestaurantReport({ org, role, name }: { org: string; role: string | null; name: string }) {
  const costVisible = restaurantCostVisible(role);
  const perf = useQuery(performanceOptions(org, role, costVisible)), ind = useQuery(indicatorsOptions(org, costVisible)), settings = useQuery(restSettingsOptions(org));
  const buildExtra = (key: string, from: string, to: string): ReportSection[] => {
    if (key === "produtos" && perf.data) {
      const s = productPerformance(perf.data.orders, perf.data.items, perf.data.costs, from, to), share = (v: number) => s.revenue > 0 ? v / s.revenue * 100 : 0;
      const sold = [...s.products].sort((a, b) => b.quantity - a.quantity).slice(0, 10), profit = s.products.filter(p => p.margin !== null).sort((a, b) => (b.margin ?? 0) - (a.margin ?? 0)).slice(0, 10);
      return [{ kind: "table", title: "Produtos mais vendidos", note: `Pedidos fechados no período · ticket médio por pedido de ${money(s.ticket)}.`, head: ["Produto", "Quantidade", "Vendas", "Participação", "Ticket por item"], empty: "Nenhuma venda fechada no período.", rows: sold.map(p => [p.name, p.quantity.toLocaleString("pt-BR"), money(p.revenue), percent(share(p.revenue)), money(p.revenue / p.quantity)]) },
        ...(costVisible ? [{ kind: "table" as const, title: "Produtos mais lucrativos", note: "Margem após o custo dos ingredientes; só produtos com custo registrado em todas as vendas.", head: ["Produto", "Vendas", "Custo", "Lucro bruto", "Margem"], empty: "Nenhum produto com custo registrado no período.", rows: profit.map(p => [p.name, money(p.revenue), money(p.cost), money(p.margin ?? 0), p.marginPercent === null ? "-" : percent(p.marginPercent)]) }] : [])];
    }
    if (key === "cmv" && ind.data && costVisible) {
      const c = cmvPeriod(ind.data.costs, from, to), months = cmvByMonth(ind.data.costs).slice(-12);
      return [{ kind: "cards", title: "CMV — Custo da Mercadoria Vendida", note: "Custo registrado nas baixas de estoque de cada pedido fechado.", items: [{ label: "CMV total", value: money(c.cost) }, { label: "CMV sobre o faturamento", value: c.percent === null ? "-" : percent(c.percent), note: "Vendas com custo registrado" }, { label: "Faturamento com custo", value: money(c.coveredRevenue), note: `de ${money(c.revenue)} vendidos` }, { label: "Vendas sem custo", value: String(c.missing), tone: c.missing ? "bad" : "neutral", note: "Produtos sem ficha técnica" }] },
        { kind: "bars", title: "Evolução mensal do CMV (%)", format: n => `${n.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%`, empty: "Ainda não há vendas com custo registrado.", data: months.map(m => ({ label: tag(m.month), value: m.percent })) },
        { kind: "table", title: "CMV por mês", head: ["Mês", "CMV", "Faturamento com custo", "CMV %", "Vendas sem custo"], empty: "Ainda não há vendas com custo registrado.", rows: months.map(m => [tag(m.month), money(m.cost), money(m.revenue), m.percent === null ? "-" : percent(m.percent), String(m.missing)]) }];
    }
    if (key === "operacao" && ind.data) {
      const late = settings.data?.lateAfter ?? 30, t = serviceTimes(ind.data.orders, from, to, new Date().toISOString(), late);
      return [{ kind: "cards", title: "Indicadores operacionais", note: "Tempos calculados pelos horários registrados automaticamente em cada pedido.", items: [{ label: "Tempo médio de atendimento", value: mins(t.service), note: `${t.serviceCount} pedido(s) concluído(s)` }, { label: "Tempo médio de preparo", value: mins(t.preparation), note: `${t.preparationCount} com preparo registrado` }, { label: "Pedidos no período", value: String(t.orders), note: "Cancelados não entram" }, { label: "Atrasados agora", value: String(t.late), tone: t.late ? "bad" : "neutral", note: `Mais de ${late} min · ${t.active} em andamento` }] }];
    }
    return [];
  };
  return <ReportBuilder org={org} service="restaurant" name={name} countLabel="Pedidos fechados" loading={perf.isPending || ind.isPending}
    extraOptions={[{ key: "produtos", label: "Produtos mais vendidos e mais lucrativos" }, ...(costVisible ? [{ key: "cmv", label: "CMV" }] : []), { key: "operacao", label: "Indicadores operacionais" }]} buildExtra={buildExtra} />;
}
