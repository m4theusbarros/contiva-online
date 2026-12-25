import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Pencil, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { companyInitials, prepareCompanyLogo } from "@/lib/company-logo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Logo } from "@/components/site/Logo";

type Props = { org: string; name: string; service: "Hospedagem" | "Restaurante" | "Barbearia" };

function CompanyImage({ name, logo }: { name: string; logo: string | null }) {
  const [failed, setFailed] = useState(false);
  return <span className="biz-company-image">{logo && !failed ? <img src={logo} alt={`Logo de ${name}`} onError={() => setFailed(true)} /> : <span aria-hidden="true">{companyInitials(name)}</span>}</span>;
}

export function CompanyBrand(props: Props) {
  return <BrandEditor key={props.org} {...props} />;
}

function BrandEditor({ org, name, service }: Props) {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [changed, setChanged] = useState(false);
  const [error, setError] = useState("");
  const query = useQuery({ queryKey: ["company-brand", org], queryFn: async () => {
    const [company, role] = await Promise.all([
      supabase.from("organizations").select("logo_data").eq("id", org).single(),
      supabase.rpc("org_role_of", { _org: org }),
    ]);
    if (company.error) throw company.error;
    if (role.error) throw role.error;
    return { logo: company.data.logo_data, editable: role.data === "owner" || role.data === "manager" };
  } });
  const logo = query.data?.logo ?? null;
  const save = async () => {
    if (busy || preparing || !changed) return;
    setBusy(true); setError("");
    try {
      const result = await supabase.rpc("set_company_logo", draft === null ? { _org: org } : { _org: org, _logo: draft });
      if (result.error) throw result.error;
      await qc.invalidateQueries({ queryKey: ["company-brand", org] });
      setOpen(false);
      toast.success(draft ? "Logo da empresa atualizada." : "Logo da empresa removida.");
    } catch { setError("Não foi possível salvar a logo. Tente novamente."); }
    finally { setBusy(false); }
  };
  return <>
    <div className="biz-brand biz-company-brand">
      <CompanyImage key={logo} name={name} logo={logo} />
      <div className="biz-company-copy"><span className="biz-company-name">{name}</span><span className="biz-sub">{service}</span></div>
      {query.data?.editable && <Button type="button" variant="ghost" size="icon" className="biz-brand-edit" title="Alterar logo da empresa" aria-label="Alterar logo da empresa" onClick={() => { setDraft(logo); setChanged(false); setError(""); setOpen(true); }}><Pencil className="h-3.5 w-3.5" /></Button>}
    </div>
    <Dialog open={open} onOpenChange={value => { if (!busy && !preparing) setOpen(value); }}>
      <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-md">
        <DialogHeader><DialogTitle>Logo da empresa</DialogTitle><DialogDescription>{name}</DialogDescription></DialogHeader>
        <div className="flex min-w-0 items-center gap-4 rounded-lg border border-border bg-muted/30 p-4"><CompanyImage key={draft} name={name} logo={draft} /><span className="min-w-0 break-words text-sm font-medium">{name}</span></div>
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" aria-label="Escolher logo da empresa" className="sr-only" disabled={busy || preparing} onChange={async event => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          setPreparing(true); setError("");
          try { setDraft(await prepareCompanyLogo(file)); setChanged(true); }
          catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível abrir a imagem."); }
          finally { setPreparing(false); }
        }} />
        <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" disabled={busy || preparing} onClick={() => input.current?.click()}>{draft ? <Upload className="h-4 w-4" /> : <ImagePlus className="h-4 w-4" />}{preparing ? "Preparando…" : draft ? "Trocar imagem" : "Enviar imagem"}</Button>{draft && <Button type="button" variant="ghost" disabled={busy || preparing} onClick={() => { setDraft(null); setChanged(true); setError(""); }}><Trash2 className="h-4 w-4" />Remover</Button>}</div>
        <p className="text-xs text-muted-foreground">PNG, JPG ou WebP · até 5 MB</p>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter><Button type="button" variant="outline" disabled={busy || preparing} onClick={() => setOpen(false)}>Cancelar</Button><Button type="button" disabled={busy || preparing || !changed} onClick={() => void save()}>{busy ? "Salvando…" : "Salvar logo"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}

export function ContivaSignature() {
  return <div className="biz-contiva-signature"><span>Uma solução</span><Logo className="h-4 w-auto" /></div>;
}