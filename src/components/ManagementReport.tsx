import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cashflowOptions } from "@/components/BusinessCashflow";
import { managementReport } from "@/lib/management-report";
import { csv, downloadText, printRows } from "@/lib/exports";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const today = () => new Date().toLocaleDateString("en-CA");
const br = (s: string) => s.split("-").reverse().join("/");
const monthName = (k: string) => new Date(`${k}-15T12:00:00Z`).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
const lastDay = (k: string) => { const d = new Date(`${k}-01T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() + 1, 0); return d.toISOString().slice(0, 10); };
const shift = (k: string, n: number) => { const d = new Date(`${k}-01T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };

export function ManagementReport({ org, service, name }: { org: string; service: "restaurant" | "hospitality"; name: string }) {
  const { data: movements } = useSuspenseQuery(cashflowOptions(org, service));
  const cur = today().slice(0, 7);
  const [a, setA] = useState(`${cur}-01`); const [b, setB] = useState(today());
  const setMonth = (k: string) => { setA(`${k}-01`); setB(k === cur ? today() : lastDay(k)); };
  const valid = a <= b;
  const r = managementReport(movements, a, b);
  const rows: unknown[][] = [
    ["Período", `${br(a)} a ${br(b)}`, "", ""],
    ["Entradas realizadas", r.income.toFixed(2), "", ""], ["Saídas realizadas", r.expenses.toFixed(2), "", ""], ["Resultado", r.result.toFixed(2), "", ""],
    ["Margem", r.margin === null ? "—" : `${r.margin}%`, "", ""], ["", "", "", ""], ["Mês", "Entradas", "Saídas", "Resultado"],
    ...r.byMonth.map(x => [monthName(x.month), x.in.toFixed(2), x.out.toFixed(2), x.result.toFixed(2)]), ["", "", "", ""], ["Origem", "Entradas", "Saídas", "Resultado"],
    ...r.bySource.map(x => [x.source, x.in.toFixed(2), x.out.toFixed(2), x.result.toFixed(2)]),
  ];
  return <section className="min-w-0 space-y-5 py-3">
    <div><h2 className="text-xl font-bold">Relatório gerencial</h2><p className="text-sm text-muted-foreground">Resultado com o dinheiro que de fato entrou e saiu. Valores previstos ficam no fluxo de caixa.</p></div>
    <div className="biz-filters">
      <Button size="sm" variant="outline" onClick={() => setMonth(cur)}>Este mês</Button><Button size="sm" variant="outline" onClick={() => setMonth(shift(cur, -1))}>Mês anterior</Button>
      <Button size="sm" variant="outline" onClick={() => { setA(`${shift(cur, -2)}-01`); setB(today()); }}>Últimos 3 meses</Button><Button size="sm" variant="outline" onClick={() => { setA(`${cur.slice(0, 4)}-01-01`); setB(today()); }}>Este ano</Button>
      <label className="grid gap-1 text-sm">De<Input aria-label="Relatório de" type="date" value={a} onChange={e => setA(e.target.value)} /></label>
      <label className="grid gap-1 text-sm">Até<Input aria-label="Relatório até" type="date" value={b} onChange={e => setB(e.target.value)} /></label>
    </div>
    {!valid ? <p className="text-sm text-destructive">A data inicial precisa ser anterior à final.</p> : <>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {[["Entradas", brl(r.income)], ["Saídas", brl(r.expenses)], ["Resultado do período", brl(r.result)], ["Margem", r.margin === null ? "—" : `${r.margin.toLocaleString("pt-BR")}%`]].map(([l, v]) => <Card key={l} className="biz-metric min-w-0 rounded-lg p-4"><p className="text-sm text-muted-foreground">{l}</p><p className={`break-words text-xl font-bold ${l === "Resultado do período" && r.result < 0 ? "text-destructive" : ""}`}>{v}</p></Card>)}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => downloadText(csv(rows), `contiva-relatorio-gerencial-${a}-a-${b}.csv`)}><Download />Exportar planilha</Button>
        <Button variant="outline" onClick={() => { try { printRows(`Relatório gerencial · ${name} · ${br(a)} a ${br(b)}`, ["Item", "Valor / Entradas", "Saídas", "Resultado"], rows); } catch { toast.error("Permita a janela de impressão."); } }}><Printer />Salvar em PDF</Button>
      </div>
      {r.count === 0 ? <p className="text-sm text-muted-foreground">Nenhuma movimentação realizada no período.</p> : <div className="grid gap-4 lg:grid-cols-2">
        {([["Resultado por mês", r.byMonth.map(x => ({ k: monthName(x.month), ...x }))], ["Resultado por origem", r.bySource.map(x => ({ k: x.source, ...x }))]] as const).map(([t, list]) => <section key={t} className="biz-panel"><h3 className="mb-3 font-semibold">{t}</h3><div className="biz-table"><table className="w-full text-sm"><thead><tr className="text-left text-muted-foreground"><th className="p-3">{t === "Resultado por mês" ? "Mês" : "Origem"}</th><th className="p-3 text-right">Entradas</th><th className="p-3 text-right">Saídas</th><th className="p-3 text-right">Resultado</th></tr></thead><tbody>{list.map(x => <tr key={x.k} className="border-t border-border"><td className="p-3 capitalize">{x.k}</td><td className="whitespace-nowrap p-3 text-right">{brl(x.in)}</td><td className="whitespace-nowrap p-3 text-right">{brl(x.out)}</td><td className={`whitespace-nowrap p-3 text-right ${x.result < 0 ? "text-destructive" : "font-medium"}`}>{brl(x.result)}</td></tr>)}</tbody></table></div></section>)}
      </div>}
    </>}
  </section>;
}
