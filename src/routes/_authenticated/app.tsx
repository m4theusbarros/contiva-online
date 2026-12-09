import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef } from "react";
import type { Json } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import { stableJson } from "@/lib/stable-json";
import { trialDaysLeft } from "@/lib/plans";
import { getPaddleEnvironment } from "@/lib/paddle";
import { customerPortal } from "@/utils/payments.functions";
import { Pricing } from "@/components/site/Pricing";
import { toast } from "sonner";
import { Mark } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { SolutionSwitcher } from "@/components/SolutionSwitcher";
import { ServiceTrialButton } from "@/components/ServiceTrialButton";
import { assertDocumentPath, assertRevision, documentRevision, documentWriteQueue, SyncConflict, withHouseMembers } from "@/lib/document-sync";

export const Route = createFileRoute("/_authenticated/app")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Meu painel — Contiva" },
      { name: "description", content: "Seu painel de finanças na Contiva." },
      { property: "og:title", content: "Meu painel — Contiva" },
      { property: "og:description", content: "Seu painel de finanças na Contiva." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AppPage,
});

type Msg = { __ctv: 1; t: string; id?: number; op?: string; args?: Record<string, unknown>; to?: string };

const isEmpty = (d: unknown) => !d || (typeof d === "object" && Object.keys(d as object).length === 0);

function AppPage() {
  const { user } = Route.useRouteContext();
  const uid = user.id;
  const frame = useRef<HTMLIFrameElement>(null);
  const flushFrame = useRef<(() => Promise<void>) | null>(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const profile = useQuery({
    queryKey: ["profile", uid],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("name, plan, trial_ends_at").eq("id", uid).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const access = useQuery({
    queryKey: ["access", uid],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_access", { check_env: getPaddleEnvironment() });
      if (error) throw error;
      return data as "paid" | "trial" | "expired" | "none";
    },
    refetchInterval: (q) => (q.state.data === "paid" ? false : 8000),
  });
  const entitlement = useQuery({ queryKey: ["finance-entitlement", uid], queryFn: async () => {
    const result = await supabase.from("service_entitlements").select("permanent,trial_ends_at").eq("user_id", uid).eq("service", "finance").maybeSingle();
    if (result.error) throw result.error;
    return result.data;
  } });
  const portal = useServerFn(customerPortal);
  async function openPortal() {
    try {
      const url = await portal({ data: { environment: getPaddleEnvironment() } });
      window.open(url, "_blank");
    } catch {
      toast.error("Não foi possível abrir sua assinatura agora.");
    }
  }
  const paid = access.data === "paid";
  const expired = access.data === "expired";
  const authorized = access.data === "paid" || access.data === "trial";

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("assinatura") === "ok") {
      toast.info("Consultando a confirmação da sua assinatura.");
    }
  }, []);

  useEffect(() => {
    if (!authorized) return;
    const HOUSE = "casal/main";
    const PRIV = `data/users/${uid}/dados`;
    const st = { householdId: null as string | null, invite: null as string | null, members: null as { owner: string; partner: string | null } | null, last: {} as Record<string, string> };
    let alive = true;
    const enqueue = documentWriteQueue();

    const post = (m: Record<string, unknown>) =>
      frame.current?.contentWindow?.postMessage({ __ctv: 1, ...m }, window.location.origin);

    async function loadHouse() {
      const { data, error } = await supabase
        .from("households")
        .select("id, data, invite_code, owner_id, partner_id")
        .or(`owner_id.eq.${uid},partner_id.eq.${uid}`)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      st.householdId = data?.id ?? null;
      st.invite = data?.invite_code ?? null;
      st.members = data ? { owner: data.owner_id, partner: data.partner_id } : null;
      // Quem divide a casa vem das colunas do banco; o documento só guarda os lançamentos.
      return data ? { raw: data.data, data: withHouseMembers(data.data, data.owner_id, data.partner_id) } : null;
    }
    async function loadPriv() {
      const { data, error } = await supabase.from("user_data").select("data").eq("user_id", uid).maybeSingle();
      if (error) throw error;
      return data ? { raw: data.data, data: data.data as unknown } : null;
    }
    async function pushSnap(path: string, force = false) {
      try {
        assertDocumentPath(path, uid);
        const row = path === HOUSE ? await loadHouse() : await loadPriv();
        if (!alive) return;
        const data = (row?.data ?? null) as unknown;
        const key = stableJson(data);
        if (!force && key === st.last[path]) return;
        st.last[path] = key;
        post({ t: "snap", path, revision: documentRevision(data), exists: !isEmpty(data), data: isEmpty(data) ? null : data });
      } catch (e) {
        post({ t: "snaperr", path, error: e instanceof Error ? e.message : "erro" });
      }
    }
    async function setDoc(path: string, data: unknown, expected: unknown) {
      assertDocumentPath(path, uid);
      const current = path === HOUSE ? await loadHouse() : await loadPriv();
      assertRevision(expected, current?.data ?? null);
      const json = data as NonNullable<Json>;
      if (path === HOUSE) {
        if (!st.householdId) await loadHouse();
        if (st.householdId) {
          const { data: written, error } = await supabase
            .from("households")
            .update({ data: json, updated_at: new Date().toISOString() })
            .eq("id", st.householdId)
            .eq("data", JSON.stringify(current?.raw))
            .select("id");
          if (error) throw error;
          if (!written?.length) throw new SyncConflict();
        } else {
          const { data: row, error } = await supabase
            .from("households")
            .insert({ owner_id: uid, data: json })
            .select("id, invite_code")
            .single();
          if (error) { if (error.code === "23505") throw new SyncConflict(); throw error; }
          st.householdId = row.id;
          st.invite = row.invite_code;
          st.members = { owner: uid, partner: null };
        }
      } else if (path === PRIV) {
        if (current) {
          const { data: written, error } = await supabase.from("user_data")
            .update({ data: json, updated_at: new Date().toISOString() })
            .eq("user_id", uid).eq("data", JSON.stringify(current.raw)).select("user_id");
          if (error) throw error;
          if (!written?.length) throw new SyncConflict();
        } else {
          const { error } = await supabase.from("user_data").insert({ user_id: uid, data: json });
          if (error) { if (error.code === "23505") throw new SyncConflict(); throw error; }
        }
      } else {
        throw new Error("invalid_argument");
      }
      st.last[path] = stableJson(data);
      const stored = path === HOUSE && st.members ? withHouseMembers(data, st.members.owner, st.members.partner) : data;
      return { revision: documentRevision(stored) };
    }

    async function handle(op: string, args: Record<string, unknown>) {
      switch (op) {
        case "user.id":
          return uid;
        case "user.profiles": {
          const ids = (Array.isArray(args["ids"]) ? (args["ids"] as unknown[]) : []).filter((x): x is string => typeof x === "string");
          if (!ids.length) return {};
          const { data } = await supabase.from("profiles").select("id, name").in("id", ids);
          return Object.fromEntries((data ?? []).map((p) => [p.id, { name: p.name }]));
        }
        case "doc.sub":
          await pushSnap(String(args["path"]), true);
          return true;
        case "doc.set":
          return enqueue(String(args["path"]), () => setDoc(String(args["path"]), args["data"], args["revision"]));
        case "invite":
        case "invite.revoke": {
          if (!st.householdId) await loadHouse();
          if (!st.householdId) return null;
          const { data, error } = await supabase.rpc("current_invite", { _renew: op === "invite.revoke" });
          if (error) throw error;
          st.invite = data ?? null;
          return st.invite ? `${window.location.origin}/convite/${st.invite}` : null;
        }
        default:
          throw new Error("unknown_op");
      }
    }

    async function flushBeforeLeave() {
      const child = frame.current?.contentWindow as (Window & { ctv?: { flushBeforeLeave?: () => Promise<void> } }) | null | undefined;
      if (child?.ctv?.flushBeforeLeave) await child.ctv.flushBeforeLeave();
    }
    flushFrame.current = flushBeforeLeave;
    async function signOut() {
      await flushBeforeLeave();
      await queryClient.cancelQueries();
      queryClient.clear();
      await supabase.auth.signOut();
      navigate({ to: "/auth", replace: true });
    }
    async function leave(to: string | undefined) {
      try {
        if (to === "sair") { await signOut(); return; }
        await flushBeforeLeave();
        if (to === "conta") await navigate({ to: "/conta" });
        if (to === "planos") await navigate({ to: "/planos" });
      } catch {
        toast.error("Não foi possível salvar suas alterações. Você continua na conta; tente novamente antes de sair.");
      }
    }

    function onMessage(e: MessageEvent) {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      const m = e.data as Msg;
      if (!m || m.__ctv !== 1) return;
      if (m.t === "nav") {
        void leave(m.to);
        return;
      }
      if (m.t !== "req" || typeof m.id !== "number" || !m.op) return;
      const id = m.id;
      handle(m.op, m.args ?? {}).then(
        (value) => post({ t: "res", id, ok: true, value }),
        (err) => post({ t: "res", id, ok: false, error: err instanceof Error ? err.message : "erro", code: err?.code }),
      );
    }
    window.addEventListener("message", onMessage);

    const channel = supabase
      .channel(`ctv-${uid}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "households" }, () => void pushSnap(HOUSE))
      .on("postgres_changes", { event: "*", schema: "public", table: "user_data", filter: `user_id=eq.${uid}` }, () =>
        void pushSnap(PRIV),
      )
      .subscribe();

    return () => {
      alive = false;
      flushFrame.current = null;
      window.removeEventListener("message", onMessage);
      supabase.removeChannel(channel);
    };
  }, [uid, navigate, queryClient, authorized]);

  const days = entitlement.data?.trial_ends_at ? trialDaysLeft(entitlement.data.trial_ends_at) : null;
  const onTrial = access.data === "trial";

  return (
    <div className="flex h-dvh flex-col bg-background">
      <div className="flex min-h-10 shrink-0 flex-wrap items-center justify-between gap-2 bg-deep px-4 py-2 text-xs text-deep-foreground">
        <Link to="/" className="flex items-center gap-2 font-semibold">
          <Mark className="h-5 w-5" /> contiva<span className="-ml-2 text-leaf">.</span>
        </Link>
        <Button variant="glass" size="sm" asChild><Link to="/conta" onClick={(event) => {
          event.preventDefault();
          void (async () => {
            try { await flushFrame.current?.(); await navigate({ to: "/conta" }); }
            catch { toast.error("Não foi possível salvar suas alterações. Tente novamente antes de sair."); }
          })();
        }}>Minha conta</Link></Button>
        <SolutionSwitcher current="finance" tone="dark" beforeLeave={async () => { try { await flushFrame.current?.(); } catch (error) { toast.error("Não foi possível salvar suas alterações. Tente novamente antes de sair."); throw error; } }} />
        {!paid && !onTrial && (
          <Link to="/planos" className="rounded-full bg-leaf px-3 py-1 font-semibold text-accent-foreground">
            Planos
          </Link>
        )}
        {entitlement.data?.permanent && <p>Acesso permanente · sem validade</p>}
        {paid && !entitlement.data?.permanent && (
          <Button type="button" variant="glass" size="sm" onClick={() => void openPortal()}>
            Minha assinatura
          </Button>
        )}
        {!paid && onTrial && days !== null && (
          <p className="truncate">
            {days > 0 ? (
              <>Teste grátis: <b>{days} {days === 1 ? "dia restante" : "dias restantes"}</b></>
            ) : (
              <b>Seu teste grátis terminou</b>
            )}
            <Link to="/planos" className="ml-3 rounded-full bg-leaf px-3 py-1 font-semibold text-accent-foreground">
              Ver planos
            </Link>
          </p>
        )}
      </div>
      {expired ? (
        <div className="flex-1 overflow-auto grid-paper px-5 py-14">
          <div className="mx-auto max-w-2xl text-center">
            <h1 className="text-3xl font-bold md:text-4xl">{entitlement.data ? "Seu teste grátis terminou" : "Conheça Finanças"}</h1>
            <p className="mt-3 text-muted-foreground">
              Seus dados estão guardados. Escolha um plano para continuar usando a Contiva.
            </p>
            {!entitlement.isPending && !entitlement.error && !entitlement.data && <div className="mt-5"><ServiceTrialButton service="finance" /></div>}
          </div>
          <div className="mt-10">
            <Pricing />
          </div>
        </div>
      ) : !authorized ? (
        <div className="flex flex-1 items-center justify-center gap-3 px-5">
          <p role="status">{access.isPending ? "Verificando seu acesso…" : "Não foi possível verificar seu acesso."}</p>
          {!access.isPending && <Button onClick={() => void access.refetch()}>Tentar novamente</Button>}
        </div>
      ) : (
      <iframe
        ref={frame}
        title="Contiva — painel de finanças"
        src={`/financas/app.html#u=${uid}`}
        className="w-full flex-1 border-0"
      />
      )}
    </div>
  );
}
