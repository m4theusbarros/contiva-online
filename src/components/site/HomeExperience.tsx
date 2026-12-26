import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, RotateCcw, Move, PiggyBank, BedDouble, UtensilsCrossed, LayoutDashboard, Wallet, CalendarDays, ChartNoAxesCombined, CreditCard, Bell, Check, Scissors } from "lucide-react";
import { Button } from "@/components/ui/button";

const choices = [
  { name: "Finanças", to: "/financas", icon: PiggyBank, text: "Seu dinheiro, com mais clareza. Sozinho ou a dois.", menus: ["Visão geral", "Fluxo de caixa", "Cartões", "Nossa casa", "Orçamento e metas"], metrics: [["Entradas previstas", "R$ 8.400,00"], ["Gastos do mês", "R$ 4.917,10"], ["Saldo previsto", "R$ 3.482,90"]] },
  { name: "Hospedagem", to: "/hospedagem", icon: BedDouble, text: "Da reserva ao check-out, sua hospedagem em ordem.", menus: ["Visão geral", "Calendário", "Reservas", "Check-ins", "Painel financeiro"], metrics: [["Ocupação", "75%"], ["Diária média", "R$ 250,00"], ["Quartos cadastrados", "12"]] },
  { name: "Restaurante", to: "/restaurante", icon: UtensilsCrossed, text: "Dos pedidos aos resultados, mais controle na sua operação.", menus: ["Visão geral", "Pedidos", "Cardápio", "Estoque", "Painel financeiro"], metrics: [["Faturamento", "R$ 2.850,00"], ["Pedidos fechados", "38"], ["Ticket médio", "R$ 75,00"]] },
  { name: "Barbearia", to: "/barbearia", icon: Scissors, text: "Agenda, clientes e resultados da sua barbearia em dia.", menus: ["Início", "Agenda", "Atendimentos", "Clientes", "Financeiro"], metrics: [["Recebimentos", "R$ 1.280,00"], ["Atendimentos", "24"], ["Ticket médio", "R$ 53,33"]] },
] as const;
const menuIcons = [LayoutDashboard, Wallet, CalendarDays, CreditCard, ChartNoAxesCombined];

/** Public product previews only: never mount authenticated dashboards or load customer data. */
function DashboardPreview({ index }: { index: number }) {
  const choice = choices[index] ?? choices[0];
  return <div className="home-dashboard">
    <aside className="home-dashboard-sidebar">
      <span className="font-display text-xl font-semibold">contiva<span className="text-leaf">.</span></span>
      <span className="mt-1 text-[9px] text-muted-foreground">{choice.name}</span>
      <div className="mt-7 space-y-2">{choice.menus.map((label, i) => { const Icon = menuIcons[i] ?? LayoutDashboard; return <div key={label} className={`flex items-center gap-2 rounded-md px-2 py-2 text-[9px] ${i === 0 ? "bg-secondary font-semibold text-primary" : "text-muted-foreground"}`}><Icon size={12} />{label}</div>; })}</div>
      <div className="mt-auto flex items-center gap-2 border-t border-border pt-4 text-[9px] text-muted-foreground"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-secondary text-primary"><choice.icon size={12} /></span>Conta de demonstração</div>
    </aside>
    <div className="home-dashboard-main">
      <div className="flex items-center justify-between border-b border-border pb-3"><div className="flex items-center gap-2"><choice.icon size={14} className="text-primary" /><span className="text-[10px] font-semibold">{choice.name}</span></div><div className="flex items-center gap-3 text-muted-foreground"><span className="text-[8px]">Dezembro · 2026</span><Bell size={12} /></div></div>
      <div className="mb-4 mt-4 flex items-center justify-between"><div><h3 className="text-base font-semibold">Visão geral</h3><p className="mt-1 text-[9px] text-muted-foreground">Tudo o que importa, em um só lugar.</p></div><span className="rounded-md bg-primary px-2.5 py-1.5 text-[8px] text-primary-foreground">{index === 0 ? "Seu mês em dia" : index === 1 ? "Nova reserva" : index === 3 ? "Novo agendamento" : "Novo pedido"}</span></div>
      <div className="grid grid-cols-3 gap-2">{choice.metrics.map(([label, value], i) => <div key={label} className={`rounded-lg border p-2.5 ${i === 2 ? "border-primary/20 bg-secondary" : "border-border bg-card"}`}><p className="text-[8px] text-muted-foreground">{label}</p><p className={`mt-2 whitespace-nowrap text-[15px] font-semibold tracking-tight ${i === 2 ? "text-primary" : "text-foreground"}`}>{value}</p></div>)}</div>
      {index === 3 ? <div className="mt-3 rounded-lg border border-border p-3"><p className="text-[10px] font-semibold">Agenda do dia</p>{[["09:00","Corte","Concluído"],["10:30","Corte + barba","Aguardando"],["11:15","Barba","Agendado"]].map(([at,label,status])=><div key={at} className="flex justify-between border-b border-border py-3 text-[9px]"><span>{at} · {label}</span><span className="text-primary">{status}</span></div>)}</div> : index === 1 ? <div className="mt-3 rounded-lg border border-border p-3"><div className="flex justify-between text-[10px] font-semibold"><span>Calendário de ocupação</span><span className="text-[8px] font-normal text-muted-foreground">15 – 21 dez</span></div><div className="home-calendar mt-3"><span>Quarto</span>{[15,16,17,18,19,20,21].map(d => <span key={d}>{d}</span>)}{[101,102,103].map((room, row) => <div className="contents" key={room}><span>{room}</span>{[0,1,2,3,4,5,6].map(day => <span key={day} className={day >= row && day < row + 4 ? "bg-secondary text-primary" : "bg-muted/50 text-muted-foreground"}>{day === row ? "Reserva" : day >= row && day < row + 4 ? "—" : "·"}</span>)}</div>)}</div><p className="mt-3 flex items-center gap-1.5 text-[8px] text-primary"><Check size={10} />Reservas e disponibilidade organizadas</p></div> : <div className="mt-3 grid grid-cols-[1.4fr_1fr] gap-3"><div className="rounded-lg border border-border p-3"><p className="text-[10px] font-semibold">{index === 0 ? "Entradas e gastos" : "Vendas em perspectiva"}</p><div className="home-chart mt-3" aria-hidden="true">{[42,68,54,82,64,93,75,100].map((height, bar) => <div key={bar} className="flex h-full flex-1 items-end gap-1"><span className="w-full rounded-t-sm bg-primary/80" style={{ height: `${height}%` }} /><span className="w-full rounded-t-sm bg-leaf-soft" style={{ height: `${height * 0.6}%` }} /></div>)}</div><div className="mt-2 flex justify-between text-[7px] text-muted-foreground"><span>{index === 0 ? "Jan" : "Seg"}</span><span>{index === 0 ? "Dez" : "Dom"}</span></div></div><div className="rounded-lg border border-border p-3"><p className="text-[10px] font-semibold">{index === 0 ? "Gastos por categoria" : "Pedidos"}</p>{index === 0 ? <><div className="home-donut mx-auto my-3" /><div className="flex justify-between text-[8px] text-muted-foreground"><span>Moradia</span><span>42%</span></div></> : <div className="mt-3 space-y-3">{[["Mesa 04", "Servido"], ["Mesa 02", "Em preparo"], ["Balcão", "Fechado"]].map(([table, status]) => <div key={table} className="flex items-center justify-between gap-1 border-b border-border pb-2 text-[8px]"><span>{table}</span><span className="rounded bg-secondary px-1 py-0.5 text-primary">{status}</span></div>)}</div>}</div></div>}
      <div className="mt-3 flex justify-between text-[8px] text-muted-foreground"><span>{index === 0 ? "Contas, cartões e metas" : index === 1 ? "Reservas, hóspedes e recebimentos" : index === 3 ? "Agenda, clientes e comissões" : "Mesas, estoque e resultados"}</span><span>Dados ilustrativos</span></div>
    </div>
  </div>;
}

export default function HomeExperience() {
  const [selected, setSelected] = useState(0);
  const [ready, setReady] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const reducedMotion = useRef(false);
  const choice = choices[selected] ?? choices[0];
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => { reducedMotion.current = media.matches; };
    update(); media.addEventListener("change", update); setReady(true);
    return () => media.removeEventListener("change", update);
  }, []);
  function reset() {
    stage.current?.style.setProperty("--pointer-x", "0");
    stage.current?.style.setProperty("--pointer-y", "0");
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    if (!stage.current || reducedMotion.current || (event.pointerType === "touch" && event.buttons === 0)) return;
    const bounds = stage.current.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, ((event.clientX - bounds.left) / bounds.width - 0.5) * 2));
    const y = Math.max(-1, Math.min(1, ((event.clientY - bounds.top) / bounds.height - 0.5) * 2));
    stage.current.style.setProperty("--pointer-x", x.toFixed(3));
    stage.current.style.setProperty("--pointer-y", y.toFixed(3));
  }
  return <div className="home-experience" data-testid="home-3d" data-scene-ready={ready ? "true" : "false"}>
    <div className="relative z-10 mx-auto flex w-fit max-w-full flex-wrap justify-center gap-1 rounded-2xl border border-border bg-card p-1 shadow-soft" role="group" aria-label="Selecionar solução no 3D">{choices.map((item, index) => <Button key={item.name} variant={selected === index ? "default" : "ghost"} aria-pressed={selected === index} className="h-9 min-w-0 gap-1.5 rounded-full px-3 text-[11px] sm:px-5 sm:text-xs" onClick={() => setSelected(index)}><item.icon size={14} className="shrink-0" />{item.name}</Button>)}</div>
    <div ref={stage} className="home-dashboard-stage" onPointerMove={move} onPointerLeave={reset} onPointerUp={event => { if (event.pointerType === "touch") reset(); }}>
      <div className="home-orbit home-orbit-one" aria-hidden="true" /><div className="home-orbit home-orbit-two" aria-hidden="true" />
      {choices.map((item, index) => { const slot = index === selected ? 0 : (index === (selected + 1) % choices.length ? 1 : -1); return <div key={item.name} className={`home-dashboard-plane ${slot === 0 ? "is-selected" : ""}`} data-testid={`dashboard-preview-${index}`} style={{ "--slot": slot, display: index === (selected + 2) % choices.length ? "none" : undefined } as CSSProperties} aria-hidden={slot !== 0} inert={slot !== 0}><DashboardPreview index={index} /></div>; })}
      <div className="home-product-chip home-product-chip-left" aria-hidden="true"><Check size={14} /><span>Mais organização.<br /><strong>Menos complicação.</strong></span></div>
      <div className="home-product-chip home-product-chip-right" aria-hidden="true"><choice.icon size={17} /><span>Seu dia a dia,<br /><strong>sob controle.</strong></span></div>
    </div>
    <div className="relative z-10 mx-auto flex max-w-xl flex-wrap items-center justify-center gap-x-5 gap-y-3 px-4"><p className="text-center text-xs text-muted-foreground">{choice.text}</p><Link to={choice.to} aria-label={`Conhecer ${choice.name}`} className="flex items-center gap-1 text-xs font-semibold text-primary">Conhecer {choice.name}<ArrowUpRight size={14} /></Link></div>
    <div className="mt-3 flex items-center justify-center gap-3 text-[10px] text-muted-foreground"><span className="flex items-center gap-1.5"><Move size={12} />Mova o cursor ou arraste sobre o painel</span><Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Restaurar posição do 3D" onClick={reset}><RotateCcw size={12} /></Button></div>
  </div>;
}
