import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Coffee, FileText, Pencil, Trash2, UserPlus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { breakfastList, breakfastTotals, checkinGroups, docProblem, expectedGuests, missingGuests, DOC_ACCEPT, DOC_TYPES } from "@/lib/checkins";
import { can, type Perms } from "@/lib/permissions";

type Tables = Database["public"]["Tables"];
type StayGuest = Tables["hosp_stay_guests"]["Row"];
type Doc = Tables["hosp_documents"]["Row"];
type Link = Pick<Tables["hosp_guest_links"]["Row"], "id" | "reservation_id" | "submitted_at" | "submission" | "revoked_at">;
type Res = { id: string; status: string; check_in: string; check_out: string; adults: number; children: number; room_id: string; guest_id: string; check_in_time?: string | null; check_out_time?: string | null };
export type StayProps = { org: string; res: Res[]; rooms: { id: string; name: string }[]; guests: { id: string; full_name: string }[]; role: string | null; perms: Perms | undefined; reload: () => void };
type Submission = { name?: string; document?: string; phone?: string; companions?: { name?: string; document?: string; birth_date?: string }[] };

const localToday = () => new Date().toLocaleDateString("sv-SE");
const br = (iso: string) => iso.split("-").reverse().join("/");
const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
const chunk = <X,>(xs: X[], n = 100) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));
const DOC_LABELS = ["RG", "CPF", "CNH", "Passaporte", "Certidão", "Outro"];
const ERRORS: Record<string, string> = { forbidden: "Seu acesso não permite essa ação.", invalid_status: "Essa ação não vale para a situação atual da reserva. Atualize a página.", org_mismatch: "Esse registro não pertence a esta reserva." };
const errText = (e: { message?: string; code?: string } | null | undefined) => { const m = e?.message ?? ""; for (const k in ERRORS) if (m.includes(k)) return ERRORS[k]!; return e?.code === "42501" || m.includes("row-level") ? ERRORS["forbidden"]! : "Não foi possível salvar. Tente novamente."; };

async function loadStays(org: string, ids: string[]) {
  const parts = await Promise.all(chunk(ids).map(async (part) => {
    const [g, d, l] = await Promise.all([
      supabase.from("hosp_stay_guests").select("*").eq("org_id", org).in("reservation_id", part).order("created_at"),
      supabase.from("hosp_documents").select("*").eq("org_id", org).in("reservation_id", part).order("created_at"),
      supabase.from("hosp_guest_links").select("id,reservation_id,submitted_at,submission,revoked_at").eq("org_id", org).in("reservation_id", part),
    ]);
    if (g.error) throw g.error;
    if (d.error) throw d.error;
    if (l.error) throw l.error;
    return { guests: g.data ?? [], docs: d.data ?? [], links: l.data ?? [] };
  }));
  return { guests: parts.flatMap(p => p.guests) as StayGuest[], docs: parts.flatMap(p => p.docs) as Doc[], links: parts.flatMap(p => p.links) as Link[] };
}
const staysKey = (org: string, ids: string[]) => ["hosp-stays", org, [...ids].sort().join(",")];

export function CheckIns({ org, res, rooms, guests, role, perms, reload }: StayProps) {
  const today = localToday();
  const groups = checkinGroups(res, today);
  const ids = [...groups.late, ...groups.today, ...groups.inHouse, ...groups.upcoming].map(r => r.id);
  const q = useQuery({ queryKey: staysKey(org, ids), queryFn: () => loadStays(org, ids) });
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ["hosp-stays", org] });
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const staff = ["owner", "manager", "operator"].includes(role ?? "");
  const canStay = staff && can(perms, "reservas", "edit");
  const guestName = (id: string) => guests.find(g => g.id === id)?.full_name ?? "Hóspede";
  const roomName = (id: string) => rooms.find(r => r.id === id)?.name ?? "Quarto";
  const stayGuests = (id: string) => (q.data?.guests ?? []).filter(g => g.reservation_id === id);
  const run = async (fn: "hosp_check_in" | "hosp_check_out", r: Res, ok: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await supabase.rpc(fn, { _res: r.id });
      if (result.error) { toast.error(errText(result.error)); return; }
      toast.success(ok); reload(); void refresh();
    } finally { setBusy(false); }
  };
  const checkIn = (r: Res) => {
    const missing = missingGuests(r, stayGuests(r.id).length);
    if (missing > 0 && !confirm(`Ainda falta cadastrar ${missing} hóspede(s) desta reserva. Fazer o check-in mesmo assim?`)) return;
    void run("hosp_check_in", r, "Check-in feito.");
  };
  const section = (title: string, list: Res[], empty: string, tone = "") => <section className="space-y-2">
    <h3 className={`font-semibold ${tone}`}>{title} · {list.length}</h3>
    {!list.length && <p className="text-sm text-muted-foreground">{empty}</p>}
    {list.map(r => { const registered = stayGuests(r.id).length; const docs = (q.data?.docs ?? []).filter(d => d.reservation_id === r.id).length; const sent = (q.data?.links ?? []).some(l => l.reservation_id === r.id && l.submitted_at && !l.revoked_at); return <Card key={r.id} className="min-w-0 space-y-3 p-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0"><p className="truncate font-medium">{guestName(r.guest_id)} · {roomName(r.room_id)}</p>
          <p className="text-xs text-muted-foreground">{br(r.check_in)} às {(r.check_in_time ?? "14:00").slice(0, 5)} → {br(r.check_out)} às {(r.check_out_time ?? "12:00").slice(0, 5)}</p>
          <p className="text-xs">{registered} de {expectedGuests(r)} hóspede(s) cadastrado(s) · {docs} documento(s){sent ? " · pré-check-in recebido" : ""}</p></div>
        {registered < expectedGuests(r) && <span className="shrink-0 rounded-full bg-muted px-2 py-1 text-xs">Cadastro incompleto</span>}
      </div>
      <div className="flex flex-wrap gap-2">
        {canStay && r.status === "booked" && <Button size="sm" disabled={busy} aria-label={`Fazer check-in de ${guestName(r.guest_id)}`} onClick={() => checkIn(r)}>Fazer check-in</Button>}
        {canStay && r.status === "checked_in" && <Button size="sm" disabled={busy} aria-label={`Fazer check-out de ${guestName(r.guest_id)}`} onClick={() => { if (confirm("Confirmar a saída? O quarto será enviado para limpeza.")) void run("hosp_check_out", r, "Check-out feito; quarto enviado para limpeza."); }}>Fazer check-out</Button>}
        <Button size="sm" variant="outline" aria-expanded={open === r.id} aria-label={`Hóspedes e documentos de ${guestName(r.guest_id)}`} onClick={() => setOpen(open === r.id ? null : r.id)}>{open === r.id ? "Fechar" : "Hóspedes e documentos"}</Button>
      </div>
      {open === r.id && q.data && <StayPanel org={org} r={r} guests={stayGuests(r.id)} docs={q.data.docs.filter(d => d.reservation_id === r.id)} link={q.data.links.find(l => l.reservation_id === r.id && l.submitted_at && !l.revoked_at)} staff={staff} perms={perms} refresh={refresh} />}
    </Card>; })}
  </section>;
  if (q.isPending) return <p className="text-sm text-muted-foreground">Carregando check-ins…</p>;
  if (q.error) return <div className="space-y-3"><p className="text-destructive">Não foi possível carregar os check-ins.</p><Button variant="outline" onClick={() => void q.refetch()}>Tentar novamente</Button></div>;
  return <div className="min-w-0 space-y-6">
    <div><h2 className="text-xl font-bold">Check-ins</h2><p className="text-sm text-muted-foreground">Chegadas, hóspedes de cada reserva e documentos em um só lugar.</p></div>
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">{([["Chegadas de hoje", groups.today.length], ["Atrasadas", groups.late.length], ["Hospedados agora", groups.inHouse.length], ["Saídas até hoje", groups.departures.length]] as const).map(([l, v]) => <Card key={l} className="p-3"><dt className="text-xs text-muted-foreground">{l}</dt><dd className="text-2xl font-bold">{v}</dd></Card>)}</dl>
    {groups.late.length > 0 && section("Chegadas atrasadas", groups.late, "", "text-destructive")}
    {section("Chegadas de hoje", groups.today, "Nenhuma chegada prevista para hoje.")}
    {section("Hospedados agora", groups.inHouse, "Ninguém hospedado no momento.")}
    {section("Próximas chegadas", groups.upcoming.slice(0, 20), "Nenhuma chegada programada.")}
  </div>;
}

type PanelProps = { org: string; r: Res; guests: StayGuest[]; docs: Doc[]; link: Link | undefined; staff: boolean; perms: Perms | undefined; refresh: () => Promise<void> };
const blankGuest = { full_name: "", document: "", phone: "", birth_date: "", is_child: false, breakfast: true };

function StayPanel({ org, r, guests, docs, link, staff, perms, refresh }: PanelProps) {
  const [f, setF] = useState(blankGuest);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [doc, setDoc] = useState({ guest: "", label: "RG" });
  const canAdd = staff && can(perms, "hospedes", "create"), canEdit = staff && can(perms, "hospedes", "edit"), canRemove = staff && can(perms, "hospedes", "delete");
  const submission = (link?.submission ?? null) as Submission | null;
  const pending = (submission?.companions ?? []).filter(c => c.name && !guests.some(g => norm(g.full_name) === norm(c.name ?? "")));
  const wrap = async (fn: () => Promise<string | null>, ok: string) => { if (busy) return; setBusy(true); try { const problem = await fn(); if (problem) toast.error(problem); else { toast.success(ok); await refresh(); } } finally { setBusy(false); } };
  const save = () => wrap(async () => {
    if (!f.full_name.trim()) return "Informe o nome do hóspede.";
    const row = { full_name: f.full_name.trim(), document: f.document.trim(), phone: f.phone.trim(), birth_date: f.birth_date || null, is_child: f.is_child, breakfast: f.breakfast };
    const result = editing ? await supabase.from("hosp_stay_guests").update(row).eq("id", editing).eq("org_id", org).select("id").single() : await supabase.from("hosp_stay_guests").insert({ ...row, org_id: org, reservation_id: r.id }).select("id").single();
    if (result.error) return errText(result.error);
    setF(blankGuest); setEditing(null); return null;
  }, editing ? "Hóspede atualizado." : "Hóspede adicionado.");
  const importCompanions = () => wrap(async () => {
    const result = await supabase.from("hosp_stay_guests").insert(pending.map(c => ({ org_id: org, reservation_id: r.id, full_name: (c.name ?? "").trim().slice(0, 160), document: (c.document ?? "").slice(0, 80), birth_date: c.birth_date || null })));
    return result.error ? errText(result.error) : null;
  }, "Acompanhantes incluídos.");
  const upload = (file: File | undefined) => { if (!file) return; void wrap(async () => {
    const problem = docProblem(file); if (problem) return problem;
    const { data } = await supabase.auth.getSession(); const uid = data.session?.user.id; if (!uid) return "Entre novamente para enviar.";
    const path = `${org}/${r.id}/${crypto.randomUUID()}.${DOC_TYPES[file.type]}`;
    const up = await supabase.storage.from("hosp-documents").upload(path, file, { contentType: file.type, upsert: false });
    if (up.error) return "Não foi possível enviar o arquivo. Confira seu acesso.";
    const row = await supabase.from("hosp_documents").insert({ org_id: org, reservation_id: r.id, stay_guest_id: doc.guest || null, path, file_name: file.name.slice(0, 200) || "documento", label: doc.label, mime: file.type, size: file.size, uploaded_by: uid });
    if (row.error) { await supabase.storage.from("hosp-documents").remove([path]); return errText(row.error); }
    return null;
  }, "Documento anexado."); };
  // Baixa com a sessão atual (a permissão é conferida a cada abertura) em vez de gerar um link temporário que continuaria valendo após a remoção do integrante.
  const view = async (d: Doc) => { const w = window.open("about:blank", "_blank"); const file = await supabase.storage.from("hosp-documents").download(d.path); if (file.error || !file.data) { w?.close(); toast.error("Não foi possível abrir o documento."); return; } const url = URL.createObjectURL(new Blob([file.data], { type: d.mime })); window.setTimeout(() => URL.revokeObjectURL(url), 60_000); if (w) { w.opener = null; w.location.href = url; } else window.location.assign(url); };
  const removeDoc = (d: Doc) => { if (!confirm(`Excluir o documento "${d.file_name}"?`)) return; void wrap(async () => {
    const gone = await supabase.from("hosp_documents").delete().eq("id", d.id).eq("org_id", org).select("id");
    if (gone.error || !gone.data?.length) return errText(gone.error);
    await supabase.storage.from("hosp-documents").remove([d.path]); return null;
  }, "Documento excluído."); };
  const who = (id: string | null) => guests.find(g => g.id === id)?.full_name ?? (id ? "Hóspede" : "Reserva");
  return <div className="min-w-0 space-y-4 border-t border-border pt-3">
    {submission && <div className="space-y-2 rounded-md bg-muted p-3 text-sm"><p className="font-medium">Pré-check-in recebido</p><p className="break-words text-muted-foreground">{[submission.name, submission.document, submission.phone].filter(Boolean).join(" · ")}</p>{pending.length > 0 && <><p>Acompanhantes informados: {pending.map(c => c.name).join(", ")}</p>{canAdd && <Button size="sm" disabled={busy} onClick={() => void importCompanions()}>Incluir acompanhantes na reserva</Button>}</>}</div>}
    <div className="space-y-2"><h4 className="text-sm font-semibold">Hóspedes desta reserva · {guests.length} de {expectedGuests(r)}</h4>
      {!guests.length && <p className="text-sm text-muted-foreground">Nenhum hóspede cadastrado nesta reserva.</p>}
      {guests.map(g => <div key={g.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border py-2 text-sm">
        <div className="min-w-0"><p className="truncate font-medium">{g.full_name}{g.guest_id ? " · titular" : ""}{g.is_child ? " · criança" : ""}</p><p className="break-words text-xs text-muted-foreground">{[g.document, g.phone, g.birth_date ? `nasc. ${br(g.birth_date)}` : "", g.breakfast ? "café da manhã incluso" : "sem café da manhã"].filter(Boolean).join(" · ")}</p></div>
        <div className="flex shrink-0 gap-1">{canEdit && <Button size="icon" variant="outline" aria-label={`Editar ${g.full_name}`} onClick={() => { setEditing(g.id); setF({ full_name: g.full_name, document: g.document, phone: g.phone, birth_date: g.birth_date ?? "", is_child: g.is_child, breakfast: g.breakfast }); }}><Pencil className="h-4 w-4" /></Button>}{canRemove && <Button size="icon" variant="outline" disabled={busy} aria-label={`Remover ${g.full_name}`} onClick={() => { if (confirm(`Remover ${g.full_name} desta reserva?`)) void wrap(async () => { const x = await supabase.from("hosp_stay_guests").delete().eq("id", g.id).eq("org_id", org).select("id"); return x.error || !x.data?.length ? errText(x.error) : null; }, "Hóspede removido."); }}><Trash2 className="h-4 w-4" /></Button>}</div>
      </div>)}
    </div>
    {(editing ? canEdit : canAdd) && <form className="grid gap-2 sm:grid-cols-4" onSubmit={e => { e.preventDefault(); void save(); }}>
      <label className="grid gap-1 text-xs text-muted-foreground sm:col-span-2">Nome completo<Input maxLength={160} value={f.full_name} onChange={e => setF({ ...f, full_name: e.target.value })} /></label>
      <label className="grid gap-1 text-xs text-muted-foreground">CPF ou documento<Input maxLength={80} value={f.document} onChange={e => setF({ ...f, document: e.target.value })} /></label>
      <label className="grid gap-1 text-xs text-muted-foreground">Telefone<Input maxLength={80} value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></label>
      <label className="grid gap-1 text-xs text-muted-foreground">Nascimento<Input type="date" value={f.birth_date} onChange={e => setF({ ...f, birth_date: e.target.value })} /></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.is_child} onChange={e => setF({ ...f, is_child: e.target.checked })} />Criança</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.breakfast} onChange={e => setF({ ...f, breakfast: e.target.checked })} />Café da manhã incluso</label>
      <div className="flex flex-wrap gap-2 sm:col-span-4"><Button size="sm" disabled={busy}><UserPlus className="h-4 w-4" />{editing ? "Salvar hóspede" : "Adicionar hóspede"}</Button>{editing && <Button type="button" size="sm" variant="outline" onClick={() => { setEditing(null); setF(blankGuest); }}>Cancelar edição</Button>}</div>
    </form>}
    {staff && can(perms, "hospedes") && <div className="space-y-2"><h4 className="text-sm font-semibold">Documentos · {docs.length}</h4>
      {!docs.length && <p className="text-sm text-muted-foreground">Nenhum documento anexado.</p>}
      {docs.map(d => <div key={d.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border py-2 text-sm">
        <div className="min-w-0"><p className="truncate"><FileText className="mr-1 inline h-4 w-4" />{d.label || "Documento"} · {who(d.stay_guest_id)}</p><p className="truncate text-xs text-muted-foreground">{d.file_name} · {(d.size / 1024).toFixed(0)} KB · {new Date(d.created_at).toLocaleDateString("pt-BR")}{d.guest_link_id ? " · enviado pelo hóspede" : ""}</p></div>
        <div className="flex shrink-0 gap-1"><Button size="sm" variant="outline" aria-label={`Ver ${d.file_name}`} onClick={() => void view(d)}>Ver</Button>{canRemove && <Button size="icon" variant="outline" disabled={busy} aria-label={`Excluir ${d.file_name}`} onClick={() => removeDoc(d)}><Trash2 className="h-4 w-4" /></Button>}</div>
      </div>)}
      {canAdd && <div className="flex flex-wrap items-end gap-2">
        <label className="grid gap-1 text-xs text-muted-foreground">De quem<select aria-label="Hóspede do documento" className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground" value={doc.guest} onChange={e => setDoc({ ...doc, guest: e.target.value })}><option value="">Reserva (geral)</option>{guests.map(g => <option key={g.id} value={g.id}>{g.full_name}</option>)}</select></label>
        <label className="grid gap-1 text-xs text-muted-foreground">Tipo<select aria-label="Tipo do documento" className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground" value={doc.label} onChange={e => setDoc({ ...doc, label: e.target.value })}>{DOC_LABELS.map(l => <option key={l}>{l}</option>)}</select></label>
        <label className="grid gap-1 text-xs text-muted-foreground">Arquivo (foto ou PDF, até 5 MB)<Input aria-label="Arquivo do documento" type="file" accept={DOC_ACCEPT} disabled={busy} onChange={e => { upload(e.target.files?.[0]); e.target.value = ""; }} /></label>
      </div>}
      <p className="text-xs text-muted-foreground">Os documentos ficam em área privada e só abrem para dono, gerente e operação desta hospedagem.</p>
    </div>}
  </div>;
}

export function Breakfast({ org, res, rooms, role, perms }: StayProps) {
  const [day, setDay] = useState(localToday());
  const [busy, setBusy] = useState<string | null>(null);
  const qc = useQueryClient();
  const eligible = res.filter(r => ["checked_in", "checked_out"].includes(r.status) && r.check_in < day && r.check_out >= day);
  const ids = eligible.map(r => r.id);
  const q = useQuery({ queryKey: ["hosp-breakfast", org, day, [...ids].sort().join(",")], queryFn: async () => {
    const [stays, marks] = await Promise.all([loadStays(org, ids), supabase.from("hosp_breakfast").select("id,stay_guest_id").eq("org_id", org).eq("day", day)]);
    if (marks.error) throw marks.error;
    return { guests: stays.guests, marks: marks.data ?? [] };
  } });
  const staff = ["owner", "manager", "operator"].includes(role ?? "") && can(perms, "reservas", "edit");
  const list = breakfastList(eligible, q.data?.guests ?? [], new Set((q.data?.marks ?? []).map(m => m.stay_guest_id)), day);
  const totals = breakfastTotals(list);
  const toggle = async (guestId: string, served: boolean) => {
    if (busy) return;
    setBusy(guestId);
    try {
      const result = served ? await supabase.from("hosp_breakfast").delete().eq("org_id", org).eq("stay_guest_id", guestId).eq("day", day) : await supabase.from("hosp_breakfast").insert({ org_id: org, stay_guest_id: guestId, day });
      if (result.error) { toast.error(errText(result.error)); return; }
      await qc.invalidateQueries({ queryKey: ["hosp-breakfast", org] });
    } finally { setBusy(null); }
  };
  const roomName = (id: string) => rooms.find(r => r.id === id)?.name ?? "Quarto";
  return <div className="min-w-0 space-y-5">
    <div><h2 className="text-xl font-bold">Café da manhã</h2><p className="text-sm text-muted-foreground">Controle por pessoa de quem dormiu na hospedagem na noite anterior.</p></div>
    <label className="grid max-w-48 gap-1 text-xs text-muted-foreground">Dia<Input aria-label="Dia do café da manhã" type="date" value={day} onChange={e => e.target.value && setDay(e.target.value)} /></label>
    <dl className="grid grid-cols-3 gap-2">{([["Previstos", totals.expected], ["Servidos", totals.served], ["Faltam", totals.pending]] as const).map(([l, v]) => <Card key={l} className="p-3"><dt className="text-xs text-muted-foreground">{l}</dt><dd className="text-2xl font-bold">{v}</dd></Card>)}</dl>
    {q.isPending ? <p className="text-sm text-muted-foreground">Carregando…</p> : q.error ? <p className="text-destructive">Não foi possível carregar o café da manhã.</p> : !list.length ? <p className="text-sm text-muted-foreground">Nenhum hóspede com café da manhã neste dia. Faça o check-in e cadastre os hóspedes da reserva para eles aparecerem aqui.</p> :
      <ul className="space-y-2">{list.map(x => <li key={x.guest.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border py-2">
        <div className="min-w-0"><p className="truncate font-medium">{x.guest.full_name}</p><p className="truncate text-xs text-muted-foreground">{roomName(x.reservation.room_id)}{x.reservation.check_out === day ? " · sai hoje" : ""}</p></div>
        {staff ? <Button size="sm" variant={x.served ? "default" : "outline"} disabled={busy === x.guest.id} aria-pressed={x.served} aria-label={`${x.served ? "Desmarcar" : "Marcar"} café da manhã de ${x.guest.full_name}`} onClick={() => void toggle(x.guest.id, x.served)}><Coffee className="h-4 w-4" />{x.served ? "Servido" : "Marcar servido"}</Button> : <span className="text-sm">{x.served ? "Servido" : "Pendente"}</span>}
      </li>)}</ul>}
  </div>;
}
