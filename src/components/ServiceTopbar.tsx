import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Bell, CalendarDays, Globe, LogOut, Plus, Printer, RefreshCw } from "lucide-react";
import { signOutAccount } from "@/lib/account-profile";
import { AccountIdentity } from "@/components/AccountIdentity";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SolutionSwitcher, type Solution } from "@/components/SolutionSwitcher";

type Props = { service: Solution; title: string; pending: number; pendingLabel: string; onPending: () => void; action?: { label: string; onClick: () => void } | undefined; children?: ReactNode };

/** Top bar shared by the business services: page title, date and the everyday shortcuts. */
export function ServiceTopbar({ service, title, pending, pendingLabel, onPending, action }: Props) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const date = new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "");
  const refresh = async () => { if (busy) return; setBusy(true); try { await qc.invalidateQueries(); } finally { setBusy(false); } };
  const leave = async () => { if (busy || !confirm("Sair da sua conta?")) return; setBusy(true); try { await signOutAccount(qc); await navigate({ to: "/auth", replace: true }); } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível sair."); setBusy(false); } };
  return <header className="biz-topbar">
    <div className="biz-topbar-solutions"><SolutionSwitcher current={service} /></div>
    <div className="biz-topbar-title"><h1>{title}</h1><span className="biz-topbar-date"><CalendarDays className="h-3.5 w-3.5" />{date}</span></div>
    <div className="biz-topbar-actions">
      <ThemeToggle />
      <Button variant="outline" size="icon" className="relative" title={pendingLabel} aria-label={`${pendingLabel}: ${pending}`} onClick={onPending}><Bell size={18} />{pending > 0 && <span className="biz-topbar-badge">{pending > 99 ? "99+" : pending}</span>}</Button>
      <Button variant="outline" size="icon" title="Imprimir esta tela" aria-label="Imprimir esta tela" onClick={() => window.print()}><Printer size={18} /></Button>
      <Button variant="outline" size="icon" asChild title="Abrir o site da Contiva"><a href="/" target="_blank" rel="noopener noreferrer" aria-label="Abrir o site da Contiva"><Globe size={18} /></a></Button>
      <Button variant="outline" size="icon" disabled={busy} title="Atualizar dados" aria-label="Atualizar dados" onClick={() => void refresh()}><RefreshCw size={18} className={busy ? "animate-spin" : ""} /></Button>
      <Button variant="outline" size="icon" title="Sair" aria-label="Sair da conta" disabled={busy} onClick={() => void leave()}><LogOut size={18} /></Button>
      <Link to="/conta" className="inline-flex min-w-0 max-w-52" title="Minha conta" aria-label="Minha conta"><AccountIdentity /></Link>
      {action && <Button className="biz-topbar-primary" onClick={action.onClick}><Plus className="h-4 w-4" />{action.label}</Button>}
    </div>
  </header>;
}
