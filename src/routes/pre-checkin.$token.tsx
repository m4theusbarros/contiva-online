import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Trash2 } from "lucide-react";
import { getGuestLinkInfo, uploadGuestDocument } from "@/lib/guest-link.functions";
import { docProblem, DOC_ACCEPT, DOC_MAX_PER_LINK } from "@/lib/checkins";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
export const Route = createFileRoute("/pre-checkin/$token")({ staticData: { sitemap: false }, head: () => ({ meta: [{ title: "Pré-check-in — Contiva" }, { name: "description", content: "Antecipe seus dados de chegada à hospedagem." }, { property: "og:title", content: "Pré-check-in — Contiva" }, { property: "og:description", content: "Antecipe seus dados de chegada à hospedagem." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }), component: Checkin });

type Companion = { name: string; document: string; birth_date: string };
const MAX_COMPANIONS = 10;

function Checkin() {
  const { token } = Route.useParams();
  const [f, setF] = useState({ name: "", document: "", phone: "", email: "", address: "" });
  const [companions, setCompanions] = useState<Companion[]>([]);
  const [files, setFiles] = useState<{ file: File; sent: boolean }[]>([]);
  const [busy, setBusy] = useState(false); const [done, setDone] = useState(false); const [error, setError] = useState("");
  const linkInfo = useServerFn(getGuestLinkInfo); const sendFile = useServerFn(uploadGuestDocument);
  const q = useQuery({ queryKey: ["guest-link", token], queryFn: async () => { if (!/^[a-f0-9]{64}$/.test(token)) return null; return linkInfo({ data: { token } }); } });
  const addFiles = (list: FileList | null) => {
    const next = [...files];
    for (const file of Array.from(list ?? [])) {
      if (next.length >= DOC_MAX_PER_LINK) { setError(`Envie no máximo ${DOC_MAX_PER_LINK} arquivos.`); break; }
      const problem = docProblem(file);
      if (problem) { setError(`${file.name}: ${problem}`); continue; }
      next.push({ file, sent: false });
    }
    setFiles(next);
  };
  const setCompanion = (i: number, patch: Partial<Companion>) => setCompanions(companions.map((c, j) => j === i ? { ...c, ...patch } : c));
  const submit = async () => {
    if (busy) return;
    setBusy(true); setError("");
    try {
      const state = [...files];
      for (let i = 0; i < state.length; i++) {
        const item = state[i];
        if (!item || item.sent) continue;
        const body = new FormData(); body.set("token", token); body.set("file", item.file);
        const result = await sendFile({ data: body });
        if (!result.ok) { setFiles(state); setError(`${item.file.name}: ${result.error ?? "não foi possível enviar."}`); return; }
        state[i] = { ...item, sent: true };
      }
      setFiles(state);
      const r = await supabase.rpc("hosp_guest_link_submit", { _token: token, _data: { ...f, companions: companions.filter(c => c.name.trim()).map(c => ({ ...c, name: c.name.trim() })) } });
      if (r.error) throw r.error;
      setDone(true);
    } catch { setError("Não foi possível enviar. Confira os dados ou solicite outro link."); } finally { setBusy(false); }
  };
  return <main className="mx-auto max-w-xl space-y-5 px-5 py-12"><p className="text-sm text-primary">Contiva Hospedagem</p><h1 className="text-2xl font-bold">Pré-check-in</h1>
    {q.isPending ? <p>Carregando…</p> : q.error || !q.data ? <p role="alert">Este link está vencido, cancelado ou indisponível. Solicite outro à hospedagem.</p> : done || q.data.submitted ? <p role="status">Dados enviados com sucesso. A equipe confirmará sua chegada na hospedagem.</p> : <>
      <h2 className="font-semibold">{q.data.name}</h2><p className="text-sm text-muted-foreground">{q.data.check_in.split("-").reverse().join("/")} a {q.data.check_out.split("-").reverse().join("/")}</p>
      <form className="grid gap-4" onSubmit={e => { e.preventDefault(); void submit(); }}>
        {([["name", "Nome completo", 160], ["document", "Documento", 80], ["phone", "Telefone", 80], ["email", "E-mail", 254], ["address", "Endereço", 500]] as const).map(([key, label, max]) => <label key={key} className="grid gap-1 text-sm">{label}<Input required={key === "name"} type={key === "email" ? "email" : "text"} maxLength={max} value={f[key]} onChange={e => setF({ ...f, [key]: e.target.value })} /></label>)}
        <fieldset className="grid gap-3 border-t border-border pt-4"><legend className="font-semibold">Quem vem com você</legend>
          <p className="text-sm text-muted-foreground">Informe as outras pessoas que ficarão hospedadas nesta reserva.</p>
          {companions.map((c, i) => <div key={i} className="grid gap-2 border-b border-border pb-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
            <label className="grid gap-1 text-sm">Nome do acompanhante {i + 1}<Input required maxLength={160} value={c.name} onChange={e => setCompanion(i, { name: e.target.value })} /></label>
            <label className="grid gap-1 text-sm">Documento<Input maxLength={80} value={c.document} onChange={e => setCompanion(i, { document: e.target.value })} /></label>
            <label className="grid gap-1 text-sm">Nascimento<Input type="date" value={c.birth_date} onChange={e => setCompanion(i, { birth_date: e.target.value })} /></label>
            <Button type="button" variant="outline" size="icon" aria-label={`Remover acompanhante ${i + 1}`} onClick={() => setCompanions(companions.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
          </div>)}
          {companions.length < MAX_COMPANIONS && <Button type="button" variant="outline" onClick={() => setCompanions([...companions, { name: "", document: "", birth_date: "" }])}>Adicionar acompanhante</Button>}
        </fieldset>
        <fieldset className="grid gap-3 border-t border-border pt-4"><legend className="font-semibold">Documentos (opcional)</legend>
          <label className="grid gap-1 text-sm">Foto ou PDF do documento — até {DOC_MAX_PER_LINK} arquivos de 5 MB<Input aria-label="Anexar documentos" type="file" multiple accept={DOC_ACCEPT} disabled={busy || files.length >= DOC_MAX_PER_LINK} onChange={e => { setError(""); addFiles(e.target.files); e.target.value = ""; }} /></label>
          {files.map((x, i) => <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-sm"><span className="truncate">{x.file.name} · {(x.file.size / 1024).toFixed(0)} KB{x.sent ? " · enviado" : ""}</span>{!x.sent && <Button type="button" variant="outline" size="icon" disabled={busy} aria-label={`Remover ${x.file.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>}</div>)}
        </fieldset>
        <p className="text-sm text-muted-foreground">Ao enviar, você compartilha estes dados e documentos somente com a equipe da hospedagem para esta reserva.</p>
        <Button disabled={busy}>{busy ? "Enviando…" : "Enviar dados"}</Button>{error && <p role="alert" className="text-destructive">{error}</p>}
      </form></>}
  </main>;
}
