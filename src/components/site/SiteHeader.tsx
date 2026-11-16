import { Link } from "@tanstack/react-router";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/session-context";
import { Logo } from "./Logo";
export function SiteHeader() {
 const { session }=useSession();const [open,setOpen]=useState(false);
 return <header className="site-surface sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-md"><div className="mx-auto flex min-h-20 max-w-6xl items-center justify-between gap-3 px-5"><Link to="/" aria-label="Contiva, início"><Logo /></Link><nav aria-label="Menu principal" className="hidden items-center gap-7 text-sm text-muted-foreground lg:flex"><a href="/#solucoes">Soluções</a><a href="/#sobre">Sobre</a><a href="/#tecnologia">Tecnologia</a><Link to="/planos">Planos</Link></nav><div className="flex items-center gap-2"><Button variant="ghost" asChild><Link to={session?"/conta":"/auth"} search={session?{}:{modo:"entrar"}}>{session?"Minha conta":"Entrar"}</Link></Button><Button asChild className="hidden sm:inline-flex"><Link to="/auth" search={{modo:"cadastro"}}>Começar agora<ArrowUpRight size={16}/></Link></Button><Button variant="outline" size="icon" className="lg:hidden" aria-label={open?"Fechar menu":"Abrir menu"} aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X size={18}/>:<Menu size={18}/>}</Button></div></div>{open&&<nav aria-label="Menu móvel" className="grid gap-4 border-t border-border px-5 py-5 text-sm lg:hidden">{[["Soluções","solucoes"],["Sobre","sobre"],["Tecnologia","tecnologia"]].map(([label,id])=><a key={id} href={`/#${id}`} onClick={()=>setOpen(false)}>{label}</a>)}<Link to="/planos" onClick={()=>setOpen(false)}>Planos</Link><Link to="/auth" search={{modo:"cadastro"}} onClick={()=>setOpen(false)}>Começar agora</Link></nav>}</header>;
}
