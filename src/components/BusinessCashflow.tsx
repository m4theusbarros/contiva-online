import { useState } from "react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Suspense } from "react";
import { Download, ArrowDownLeft, ArrowUpRight, CalendarDays, Receipt } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cashMovements, cashSummary, cashProjection, cashDayOffset, cashSum, restaurantSales, dueAlerts, type CashMovement } from "@/lib/business-cashflow";
import { restaurantDay } from "@/lib/restaurant";
import { brl } from "@/lib/hosp";
import { csv, downloadText } from "@/lib/exports";

export const cashflowOptions = (org: string, service: "restaurant" | "hospitality") => queryOptions({
  queryKey: ["business-cashflow",org,service], queryFn: async () => {
    // Paginate each original source; derived hospitality expenses must not be queried here.
    const read = async <T,>(fetch: (start: number, end: number) => PromiseLike<{data: T[] | null; error: unknown}>) => {
      const all: T[] = []; for (let start=0; ;start+=500) { const r=await fetch(start,start+499);if(r.error)throw r.error;all.push(...r.data??[]);if((r.data?.length??0)<500)return all; }
    };
    const entries = await read((a,b)=>supabase.from("biz_entries").select("*").eq("org_id",org).order("id").range(a,b));
    if(service==="restaurant"){
      const [orders,items]=await Promise.all([
        read((a,b)=>supabase.from("rest_orders").select("id,status,created_at,closed_at,customer").eq("org_id",org).eq("status","closed").order("id").range(a,b)),
        read((a,b)=>supabase.from("rest_order_items").select("order_id,quantity,unit_price").eq("org_id",org).order("id").range(a,b)),
      ]);
      return [...cashMovements(entries),...restaurantSales(orders,items)];
    }
    const [payments,corrections,expenses,reservations,charges] = await Promise.all([
      read((a,b)=>supabase.from("hosp_payments").select("*").eq("org_id",org).order("id").range(a,b)),
      read((a,b)=>supabase.from("hosp_payment_corrections").select("*").eq("org_id",org).order("original_id").range(a,b)),
      read((a,b)=>supabase.from("hosp_expenses").select("*").eq("org_id",org).order("id").range(a,b)),
      read((a,b)=>supabase.from("hosp_reservations").select("*").eq("org_id",org).order("id").range(a,b)),
      read((a,b)=>supabase.from("hosp_charges").select("*").eq("org_id",org).order("id").range(a,b)),
    ]);
    return cashMovements(entries,{payments,corrections,expenses,reservations,charges});
  },
});
const dateLabel = (d:string)=>d.split("-").reverse().join("/");
function MovementList({rows}: {rows: CashMovement[]}) {
  return <div className="divide-y divide-border">{rows.length===0?<p className="py-6 text-sm text-muted-foreground">Nenhum lançamento.</p>:rows.map(m=><div key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="break-words font-medium">{m.description}</p><p className="text-xs text-muted-foreground">{dateLabel(m.date)} · {m.source} · {m.state==="actual"?"Realizado":"Previsto"}</p></div><strong className={m.direction==="out"?"shrink-0 text-destructive":"shrink-0 text-primary"}>{m.direction==="out"?"−":"+"}{brl(m.amount)}</strong></div>)}</div>;
}
function Cashflow({org,service,onAccounts}:{org:string;service:"restaurant"|"hospitality";onAccounts:()=>void}) {
  const {data:movements}=useSuspenseQuery(cashflowOptions(org,service));
  const today=service === "restaurant" ? restaurantDay() : new Date().toISOString().slice(0,10);
  const [from,setFrom]=useState(today.slice(0,7)+"-01"),[to,setTo]=useState(today),[days,setDays]=useState("7"),[mode,setMode]=useState("all");
  const [detail,setDetail]=useState<null|{title:string;rows:CashMovement[]}>(null);
  const valid=from!==""&&to!==""&&from<=to;
  const summary=cashSummary(movements,today,from,to);const projection=cashProjection(movements,today,Number(days));
  const rows=movements.filter(m=>m.date>=from&&m.date<=to&&(mode==="all"||m.state===mode)).sort((a,b)=>b.date.localeCompare(a.date));
  const realized=movements.filter(m=>m.date>=from&&m.date<=to&&m.state==="actual");
  const cards=[{label:"Saldo registrado hoje",value:summary.today,rows:movements.filter(m=>m.state==="actual"&&m.date<=today)},{label:"Movimento líquido hoje",value:summary.daily,rows:movements.filter(m=>m.state==="actual"&&m.date===today)},{label:"Entradas realizadas",value:summary.actualIn,rows:realized.filter(m=>m.direction==="in")},{label:"Saídas realizadas",value:summary.actualOut,rows:realized.filter(m=>m.direction==="out")}];
  return <section className="min-w-0 space-y-6">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:flex sm:flex-wrap sm:justify-between"><div className="min-w-0"><h2 className="text-xl font-bold">Fluxo de caixa</h2><p className="text-sm text-muted-foreground">Saldo dos lançamentos registrados · {dateLabel(today)}</p></div><Button variant="outline" aria-label="Contas a pagar e receber" onClick={onAccounts}><Receipt className="h-4 w-4" />Contas</Button></div>
    <div className="biz-filters"><label className="grid gap-1 text-sm">De<Input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label className="grid gap-1 text-sm">Até<Input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label><Button variant="outline" onClick={()=>{setFrom(today);setTo(today);}}>Hoje</Button><Button variant="outline" onClick={()=>{setFrom(today.slice(0,7)+"-01");setTo(today);}}>Este mês</Button><Button size="icon" variant="outline" aria-label="Exportar fluxo de caixa" title="Exportar fluxo de caixa" disabled={!valid} onClick={()=>downloadText(csv([["Data","Descrição","Origem","Situação","Entrada (R$)","Saída (R$)"],...rows.map(m=>[m.date,m.description,m.source,m.state==="actual"?"Realizado":"Previsto",m.direction==="in"?m.amount:0,m.direction==="out"?m.amount:0])]),"contiva-fluxo-caixa.csv")}><Download className="h-4 w-4"/></Button></div>
    {!valid?<p className="text-destructive">Escolha um período válido.</p>:<><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{cards.map(c=><Button key={c.label} variant="outline" className="biz-metric h-auto min-h-28 min-w-0 flex-col items-start justify-between gap-3 whitespace-normal p-4 text-left" onClick={()=>setDetail({title:c.label,rows:c.rows})}><span className="text-sm text-muted-foreground">{c.label}</span><strong className="break-words text-xl">{brl(c.value)}</strong></Button>)}</div>
    <section className="biz-panel space-y-4"><h3 className="font-semibold">Previsto × realizado · período</h3><div className="biz-table"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left"><th className="p-2">Movimento</th><th className="p-2 text-right">Realizado</th><th className="p-2 text-right">Pendente previsto</th></tr></thead><tbody>{[["Entradas",summary.actualIn,summary.pendingIn],["Saídas",summary.actualOut,summary.pendingOut]].map(([l,a,p])=><tr key={String(l)} className="border-b border-border"><th className="p-2 text-left font-medium">{l}</th><td className="p-2 text-right">{brl(Number(a))}</td><td className="p-2 text-right">{brl(Number(p))}</td></tr>)}</tbody></table></div><dl className="flex flex-wrap justify-between gap-4 text-sm"><div><dt className="text-muted-foreground">Saldo anterior ao período</dt><dd className="font-semibold">{brl(summary.start)}</dd></div><div><dt className="text-muted-foreground">Saldo realizado até o fim do período</dt><dd className="font-semibold">{brl(summary.end)}</dd></div></dl></section></>}
    {summary.overdue.length>0&&<div className="flex flex-wrap items-center justify-between gap-3 border-l-2 border-destructive pl-4"><div><h3 className="font-semibold">Pendências vencidas</h3><p className="text-sm text-muted-foreground">A receber {brl(cashSum(summary.overdue,"in"))} · A pagar {brl(cashSum(summary.overdue,"out"))}</p></div><Button variant="outline" onClick={()=>setDetail({title:"Pendências vencidas",rows:summary.overdue})}>Ver pendências</Button></div>}
    <section className="biz-panel space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="flex items-center gap-2 font-semibold"><CalendarDays className="h-4 w-4"/>Projeção dos próximos dias</h3><Tabs value={days} onValueChange={setDays}><TabsList><TabsTrigger value="7">7 dias</TabsTrigger><TabsTrigger value="14">14 dias</TabsTrigger><TabsTrigger value="30">30 dias</TabsTrigger></TabsList></Tabs></div><div className="biz-table"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left"><th className="p-2">Dia</th><th className="p-2 text-right">Entradas</th><th className="p-2 text-right">Saídas</th><th className="p-2 text-right">Saldo projetado</th><th className="p-2"><span className="sr-only">Detalhes</span></th></tr></thead><tbody>{projection.map(r=><tr key={r.date} className="border-b border-border"><td className="whitespace-nowrap p-2">{dateLabel(r.date)}</td><td className="p-2 text-right text-primary">{brl(r.incoming)}</td><td className="p-2 text-right text-destructive">{brl(r.outgoing)}</td><td className={`p-2 text-right font-semibold ${r.balance<0?"text-destructive":"text-foreground"}`}>{brl(r.balance)}</td><td className="p-2"><Button variant="ghost" size="icon" disabled={!r.movements.length} title="Ver lançamentos previstos" aria-label={`Ver previsão de ${dateLabel(r.date)}`} onClick={()=>setDetail({title:`Previsão · ${dateLabel(r.date)}`,rows:r.movements})}><ArrowUpRight className="h-4 w-4"/></Button></td></tr>)}</tbody></table></div><p className="text-xs text-muted-foreground">{dateLabel(today)} a {dateLabel(cashDayOffset(today,Number(days)-1))} · Saldo registrado + compromissos pendentes nas datas previstas. Vencidos permanecem separados.</p>{service==="restaurant"?<p className="text-xs text-muted-foreground">Pedidos fechados não são recebimentos confirmados; o caixa considera as contas liquidadas.</p>:<p className="text-xs text-muted-foreground">Saldos das reservas são previstos na saída; somente pagamentos registrados entram no realizado.</p>}</section>
    <section className="space-y-3 border-t border-border pt-5"><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="flex items-center gap-2 font-semibold"><ArrowDownLeft className="h-4 w-4"/>Lançamentos do período</h3><Tabs value={mode} onValueChange={setMode}><TabsList className="h-auto flex-wrap"><TabsTrigger value="all">Todos</TabsTrigger><TabsTrigger value="actual">Realizados</TabsTrigger><TabsTrigger value="pending">Previstos</TabsTrigger></TabsList></Tabs></div>{valid&&<MovementList rows={rows}/>}</section>
    <Dialog open={!!detail} onOpenChange={open=>{if(!open)setDetail(null);}}><DialogContent className="max-h-[85vh] overflow-y-auto"><DialogHeader><DialogTitle>{detail?.title}</DialogTitle></DialogHeader><MovementList rows={detail?.rows??[]}/><Button variant="outline" onClick={()=>{setDetail(null);onAccounts();}}>Abrir contas a pagar e receber</Button></DialogContent></Dialog>
  </section>;
}
export function BusinessCashflow(props: {org:string;service:"restaurant"|"hospitality";onAccounts:()=>void}) {
  return <Suspense fallback={<p className="py-6 text-muted-foreground">Carregando fluxo de caixa…</p>}><Cashflow {...props}/></Suspense>;
}
function AlertsInner({org,service,onAccounts}:{org:string;service:"restaurant"|"hospitality";onAccounts:()=>void}) {
  const {data}=useSuspenseQuery(cashflowOptions(org,service));
  const alerts=dueAlerts(data,new Date().toLocaleDateString("en-CA"));
  if(!alerts.length)return null;
  const label=(d:number)=>d<0?`Vencida há ${-d} dia${d===-1?"":"s"}`:d===0?"Vence hoje":`Vence em ${d} dia${d===1?"":"s"}`;
  return <section role="alert" className="mb-4 rounded-2xl border border-destructive/40 bg-destructive/5 p-4"><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Contas vencendo · {alerts.length}</h2><Button size="sm" variant="outline" onClick={onAccounts}>Abrir contas</Button></div><ul className="divide-y divide-border">{alerts.slice(0,6).map(a=><li key={a.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm"><span><span className={a.days<0?"font-medium text-destructive":"font-medium"}>{label(a.days)}</span> · {a.direction==="out"?"Pagar":"Receber"}: {a.description}</span><strong>{brl(a.amount)}</strong></li>)}</ul>{alerts.length>6&&<p className="mt-1 text-xs text-muted-foreground">+{alerts.length-6} outras contas.</p>}</section>;
}
export function DueAlerts(props:{org:string;service:"restaurant"|"hospitality";onAccounts:()=>void}) {
  return <Suspense fallback={null}><AlertsInner {...props} /></Suspense>;
}
