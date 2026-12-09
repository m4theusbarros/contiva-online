import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Home } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/site/Logo";
import { useSession } from "@/hooks/session-context";

export const Route = createFileRoute("/convite/$code")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Convite para a casa — Contiva" },
      { name: "description", content: "Você foi convidado para organizar as finanças da casa juntos na Contiva." },
      { property: "og:title", content: "Você foi convidado para uma casa na Contiva" },
      { property: "og:description", content: "Aceite o convite e organizem juntos as contas da casa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: InvitePage,
});

const ERRORS = {
  invalid_code: "Esse convite não existe, venceu ou foi cancelado.",
  household_full: "Essa casa já tem duas pessoas.",
  already_shared: "Você já divide sua casa com outra pessoa.",
  already_member: "Você já faz parte de outra casa.",
  too_many_attempts: "Muitas tentativas. Aguarde uma hora e tente de novo.",
} as const;
type ErrKey = keyof typeof ERRORS;

function InvitePage() {
  const { code } = Route.useParams();
  const { session, ready } = useSession();
  const navigate = useNavigate();
  const [owner, setOwner] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "invalid" | "full" | "member">("idle");
  const [busy, setBusy] = useState(false);
  const here = `/convite/${code}`;

  useEffect(() => {
    if (!session) return;
    setState("loading");
    // Quem já divide uma casa não deve ver "convite inválido" ou "casa completa" ao reabrir o link.
    const alreadyShared = async () => ((await supabase.from("households").select("id").not("partner_id", "is", null).limit(1)).data?.length ?? 0) > 0;
    supabase.rpc("invite_info", { _code: code }).then(async ({ data, error }) => {
      const row = data?.[0];
      if (error?.message.includes("too_many_attempts")) { toast.error("Muitas tentativas. Aguarde uma hora e tente de novo."); return setState("invalid"); }
      if (error || !row) return setState((await alreadyShared()) ? "member" : "invalid");
      setOwner(row.owner_name);
      setState(!row.has_partner ? "idle" : (await alreadyShared()) ? "member" : "full");
    });
  }, [session, code]);

  async function accept() {
    setBusy(true);
    const { data: joined, error: rpcError } = await supabase.rpc("join_household", { _code: code });
    const error = rpcError ?? (joined ? null : { message: "invalid_code" });
    setBusy(false);
    if (error) {
      const key = (Object.keys(ERRORS) as ErrKey[]).find((k) => error.message.includes(k));
      toast.error(key ? ERRORS[key] : "Não foi possível aceitar o convite.");
      return;
    }
    toast.success("Pronto! Agora vocês dividem a casa.");
    navigate({ to: "/app" });
  }

  return (
    <div className="grid-paper flex min-h-screen flex-col items-center justify-center px-5 py-10">
      <Link to="/" className="mb-8"><Logo /></Link>
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 text-center shadow-soft">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-leaf text-primary-foreground">
          <Home className="h-7 w-7" />
        </div>
        {!ready ? (
          <p className="mt-6 text-muted-foreground">Carregando…</p>
        ) : !session ? (
          <>
            <h1 className="mt-6 text-2xl font-bold">Você foi convidado para uma casa</h1>
            <p className="mt-2 text-muted-foreground">Crie sua conta ou entre para aceitar o convite e organizar as contas juntos.</p>
            <div className="mt-6 grid gap-3">
              <Button asChild size="lg"><Link to="/auth" search={{ modo: "cadastro", redirect: here }}>Criar minha conta</Link></Button>
              <Button asChild size="lg" variant="outline"><Link to="/auth" search={{ modo: "entrar", redirect: here }}>Já tenho conta</Link></Button>
            </div>
          </>
        ) : state === "invalid" ? (
          <>
            <h1 className="mt-6 text-2xl font-bold">Convite inválido</h1>
            <p className="mt-2 text-muted-foreground">{ERRORS.invalid_code} Peça um novo link para quem convidou você.</p>
          </>
        ) : state === "member" ? (
          <>
            <h1 className="mt-6 text-2xl font-bold">Vocês já dividem a casa</h1>
            <p className="mt-2 text-muted-foreground">Você já faz parte de uma casa compartilhada. É só abrir Finanças para ver as contas juntos.</p>
            <Button asChild className="mt-6"><Link to="/app">Abrir Finanças</Link></Button>
          </>
        ) : state === "full" ? (
          <>
            <h1 className="mt-6 text-2xl font-bold">Casa completa</h1>
            <p className="mt-2 text-muted-foreground">{ERRORS.household_full}</p>
            <Button asChild className="mt-6"><Link to="/app">Ir para meu painel</Link></Button>
          </>
        ) : (
          <>
            <h1 className="mt-6 text-2xl font-bold">{owner ? `${owner} convidou você` : "Convite para a casa"}</h1>
            <p className="mt-2 text-muted-foreground">
              Ao aceitar, vocês passam a ver as mesmas contas da casa. Seus gastos pessoais continuam só seus.
            </p>
            <Button size="lg" className="mt-6 w-full" onClick={accept} disabled={busy || state === "loading"}>
              {busy ? "Entrando…" : "Aceitar convite"}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
