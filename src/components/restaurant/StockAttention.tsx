import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, ArrowRight, PackageCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { stockAttention } from "@/lib/inventory";
import { Button } from "@/components/ui/button";

export function StockAttention({org,onOpen}:{org:string;onOpen:()=>void}) {
  const q=useQuery({queryKey:["stock-attention",org],queryFn:async()=>{
    const r=await supabase.from("rest_ingredients").select("id,name,unit,stock,minimum,active").eq("org_id",org).order("name");
    if(r.error)throw r.error;return r.data??[];
  }});
  const rows=stockAttention(q.data??[]);
  const quantity=(n:number)=>Number(n).toLocaleString("pt-BR",{maximumFractionDigits:4});
  return <section className="space-y-3 border-y border-border py-5" aria-label="Atenções do estoque"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-lg font-bold">{rows.length?<AlertTriangle className="h-5 w-5 text-destructive"/>:<PackageCheck className="h-5 w-5 text-primary"/>}Atenções do estoque</h2><Button variant="outline" onClick={onOpen}>Ver estoque<ArrowRight className="h-4 w-4"/></Button></div>{q.isPending?<p className="text-sm text-muted-foreground">Conferindo estoque…</p>:q.error?<div className="flex flex-wrap items-center gap-3"><p className="text-sm text-destructive">Não foi possível conferir as pendências do estoque.</p><Button variant="outline" onClick={()=>void q.refetch()}>Tentar novamente</Button></div>:rows.length?<><p className="text-sm font-medium text-destructive">{rows.length} {rows.length===1?"insumo precisa":"insumos precisam"} de reposição.</p><ul className="divide-y divide-border">{rows.map(i=><li key={i.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="break-words font-semibold">{i.name}</p><p className="text-sm text-muted-foreground">Disponível {quantity(i.stock)} {i.unit} · Mínimo {quantity(i.minimum)} {i.unit}</p></div><span className="text-sm font-medium text-destructive">{Number(i.stock)<=0?"Sem estoque":Number(i.stock)<Number(i.minimum)?"Abaixo do mínimo":"No mínimo"}</span></li>)}</ul></>:<p className="text-sm text-muted-foreground">{q.data?.length?"Nenhuma pendência de reposição.":"Nenhum insumo cadastrado."}</p>}</section>;
}