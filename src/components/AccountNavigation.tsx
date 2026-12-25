import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Wallet, Building2, UtensilsCrossed, BedDouble, Settings2, ArrowLeft, ShieldCheck, LogOut, Scissors } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { AccountIdentity } from "@/components/AccountIdentity";
import { signOutAccount } from "@/lib/account-profile";
import { Button } from "@/components/ui/button";

export function AccountNavigation({ current, admin = false }: { current: "account" | "companies" | "restaurant" | "hospitality" | "barbershop" | "admin"; admin?: boolean }) {
  const navigate = useNavigate(); const qc = useQueryClient(); const [busy, setBusy] = useState(false);
  const cls = (selected: boolean) => `account-nav-link${selected ? " bg-secondary font-semibold text-primary" : ""}`;
  return <aside className="border-b border-border bg-muted/40 p-5 lg:border-r lg:border-b-0">
    <Link to="/" aria-label="Página inicial da Contiva" className="inline-flex py-2"><Logo /></Link>
    <Link to="/conta" className="mt-6 flex min-w-0 rounded-xl border border-border bg-card p-3" aria-label="Minha conta"><AccountIdentity /></Link>
    <p className="mt-7 mb-3 text-[10px] font-bold tracking-[0.16em] text-muted-foreground uppercase">Suas soluções</p>
    <nav aria-label="Soluções" className="flex flex-wrap gap-1 lg:flex-col">
      <Link to="/app" className="account-nav-link"><Wallet size={17} />Finanças</Link>
      <Link to="/empresas" search={{ tipo: "hospitality" }} className={cls(current === "hospitality")}><BedDouble size={17} />Hospedagem</Link>
      <Link to="/empresas" search={{ tipo: "restaurant" }} className={cls(current === "restaurant")}><UtensilsCrossed size={17} />Restaurante</Link>
      <Link to="/empresas" search={{ tipo: "barbershop" }} className={cls(current === "barbershop")}><Scissors size={17} />Barbearia</Link>
      <Link to="/empresas" className={cls(current === "companies")}><Building2 size={17} />Minhas empresas</Link>
    </nav>
    <div className="mt-6 border-t border-border pt-5">
      <Link to="/conta" className={cls(current === "account")}><Settings2 size={17} />Minha conta</Link>
      {admin && <Link to="/admin" className={`${cls(current === "admin")} mt-1`}><ShieldCheck size={17} />Administração</Link>}
      <Link to="/" className="account-nav-link mt-3 text-muted-foreground"><ArrowLeft size={17} />Voltar ao site</Link>
      {current !== "account" && <Button variant="ghost" className="mt-3" disabled={busy} onClick={() => { setBusy(true); void signOutAccount(qc).then(() => navigate({ to: "/auth", replace: true })).catch(e => { toast.error(e instanceof Error ? e.message : "Não foi possível sair."); setBusy(false); }); }}><LogOut size={17} />Sair da conta</Button>}
    </div>
  </aside>;
}
