import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { signOutAccount } from "@/lib/account-profile";
import { AccountIdentity } from "@/components/AccountIdentity";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/site/Logo";
import { LegalLinks } from "@/components/site/LegalLinks";
import { Checkbox } from "@/components/ui/checkbox";
import { signupAcceptance, TERMS_VERSION } from "@/lib/terms-acceptance";
import { HeroMock } from "@/components/site/HeroMock";
import { useSession } from "@/hooks/session-context";
import { safeRedirect } from "@/lib/safe-redirect";
import { TRIAL_DAYS } from "@/lib/plans";
import { SERVICE_NAMES, serviceDestination, serviceFromRedirect, type Service } from "@/lib/services";
import { BedDouble, Scissors, PiggyBank, UtensilsCrossed } from "lucide-react";
import { authErrorMessage, localizeInvalidInput } from "@/lib/auth-errors";
import { ServiceTransition } from "@/components/ServiceTransition";
import { confirmationLinkState } from "@/lib/confirmation-link";

const search = z.object({
  modo: z.enum(["entrar", "cadastro"]).optional(),
  redirect: z.string().optional(),
  servico: z.enum(["finance", "restaurant", "hospitality", "barbershop"]).optional(),
});

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  validateSearch: (s) => search.parse(s),
  head: () => ({
    meta: [
      { title: "Entrar ou criar conta — Contiva" },
      { name: "description", content: "Entre na sua conta Contiva ou crie uma nova e teste grátis por 7 dias." },
      { property: "og:title", content: "Entrar ou criar conta — Contiva" },
      { property: "og:description", content: "Acesse a Contiva e organize suas finanças." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const RKEY = "ctv_after_login";
const AKEY = "ctv_pending_explicit_acceptance";

function AuthPage() {
  const { modo, redirect, servico } = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { session, ready } = useSession();
  const [mode, setMode] = useState<"entrar" | "cadastro" | "esqueci">(modo ?? "entrar");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [linkFailed, setLinkFailed] = useState(false);
  const [confirmationReturned, setConfirmationReturned] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    const state = confirmationLinkState(window.location.search, window.location.hash);
    if (state === "confirmed") setConfirmationReturned(true);
    if (state !== "failed") return;
    setLinkFailed(true);
    setMode("entrar");
    window.history.replaceState(window.history.state, "", window.location.pathname);
  }, []);

  useEffect(() => {
    if (!confirmationReturned || !ready) return;
    if (session) {
      toast.success("E-mail confirmado! Sua conta está ativa.");
    } else {
      setLinkFailed(true);
      setMode("entrar");
    }
    setConfirmationReturned(false);
  }, [confirmationReturned, ready, session]);

  async function resendConfirmation(address: string) {
    const to = address.trim();
    if (!to) { toast.error("Informe seu e-mail para receber um novo link."); return; }
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({ type: "signup", email: to, options: { emailRedirectTo: `${window.location.origin}/auth` } });
      if (error) throw error;
      toast.success("Se houver um cadastro aguardando confirmação para " + to + ", enviamos um novo link.");
    } catch (err) {
      toast.error(authErrorMessage(err));
    } finally {
      setResending(false);
    }
  }
  const [service, setService] = useState<Service | undefined>(servico ?? serviceFromRedirect(redirect));
  const inferred = serviceFromRedirect(redirect);
  const target = service ? safeRedirect(!inferred || inferred === service ? redirect : undefined, serviceDestination(service)) : safeRedirect(redirect, "/conta");

  useEffect(() => {
    if (!ready || !session || (!service && !redirect)) return;
    let cancelled = false;
    async function finish() {
      try {
        sessionStorage.removeItem(AKEY);
        if (cancelled) return;
        const stored = sessionStorage.getItem(RKEY);
        sessionStorage.removeItem(RKEY);
        navigate({ to: safeRedirect(stored ?? target), replace: true });
      } catch {
        toast.error("Não foi possível registrar o aceite. Tente novamente.");
      }
    }
    void finish();
    return () => { cancelled = true; };
  }, [ready, session, navigate, target, service, redirect]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "cadastro") {
        const terms = signupAcceptance(service, accepted);
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth`, data: { name, ...terms } },
        });
        if (error) throw error;
        if (data.user && (data.user.identities ?? []).length === 0) {
          toast.error("Esse e-mail já tem uma conta. Entre com sua senha ou use \"Esqueci a senha\" para recuperar o acesso.");
          setMode("entrar");
          return;
        }
        if (!data.session) setPendingEmail(email);
        if (!data.session) setSent("Enviamos um link de confirmação para " + email + ". Abra seu e-mail para ativar a conta (pode levar alguns minutos — confira também o spam).");
      } else if (mode === "entrar") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          if (error.code === "email_not_confirmed") setPendingEmail(email);
          throw error;
        }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setSent("Se existir uma conta com " + email + ", você vai receber um link para criar uma nova senha.");
      }
    } catch (err) {
      toast.error(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const title = mode === "cadastro" ? "Crie sua conta" : mode === "entrar" ? "Bem-vindo de volta" : "Recuperar senha";

  if (!ready || (session && (service || redirect))) return <ServiceTransition service={service} />;

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link to="/" aria-label="Contiva, início">
          <Logo />
        </Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="text-3xl font-bold">{session ? "Qual serviço você quer acessar?" : service ? `${title} · ${SERVICE_NAMES[service]}` : title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {session ? "Sua conta é a mesma nas quatro soluções. Os acessos são independentes." : mode === "cadastro"
              ? service ? `Teste ${SERVICE_NAMES[service]} grátis por ${TRIAL_DAYS} dias.` : `Crie sua conta; depois escolha a solução e inicie seu teste de ${TRIAL_DAYS} dias.`
              : mode === "entrar"
                ? "Entre com seu e-mail e senha para acessar a Contiva."
                : "Informe seu e-mail para receber o link."}
          </p>

          {session && <div className="mt-6 space-y-4"><AccountIdentity /><div className="grid gap-2" role="group" aria-label="Serviço de acesso">{([["finance", PiggyBank], ["restaurant", UtensilsCrossed], ["hospitality", BedDouble], ["barbershop", Scissors]] as const).map(([id, Icon]) => <Button key={id} variant={service === id ? "default" : "outline"} aria-pressed={service === id} disabled={busy} onClick={() => { setService(id); setAccepted(false); setSent(null); sessionStorage.removeItem(RKEY); sessionStorage.removeItem(AKEY); }}><Icon className="h-5 w-5" />{SERVICE_NAMES[id]}</Button>)}</div><Button variant="ghost" disabled={busy} onClick={() => { setBusy(true); void signOutAccount(qc).then(async () => { setService(undefined); setPassword(""); setMode("entrar"); await navigate({ to: "/auth", replace: true }); }).catch(e => toast.error(e instanceof Error ? e.message : "Não foi possível sair.")).finally(() => setBusy(false)); }}>Sair da conta</Button></div>}

          {session ? null : sent ? (
            <div className="mt-8 rounded-2xl border border-border bg-secondary p-5 text-sm text-secondary-foreground">
              {sent}
              {mode === "cadastro" && pendingEmail && <button type="button" disabled={resending} className="mt-3 block font-semibold text-primary underline disabled:opacity-60" onClick={() => void resendConfirmation(pendingEmail)}>{resending ? "Enviando…" : "Reenviar e-mail de confirmação"}</button>}
              <button type="button" className="mt-3 block font-semibold text-primary underline" onClick={() => { setSent(null); setMode("entrar"); }}>
                Voltar para entrar
              </button>
            </div>
          ) : (
            <>
              {mode === "cadastro" && <div className="mt-6 flex items-start gap-3"><Checkbox id="terms-acceptance" checked={accepted} onCheckedChange={(value) => setAccepted(value === true)} /><Label htmlFor="terms-acceptance" className="block text-sm leading-6">Li e aceito os <Link to="/termos" target="_blank" className="text-primary underline">Termos de Uso</Link> para {service ? SERVICE_NAMES[service] : "sua conta Contiva"}, versão {TERMS_VERSION}.</Label></div>}
              {mode === "entrar" && (linkFailed || pendingEmail) && <div role="status" className="mt-6 rounded-2xl border border-border bg-secondary p-4 text-sm text-secondary-foreground">{linkFailed ? "Este link de confirmação expirou ou já foi usado. Se sua conta já foi confirmada, entre com sua senha. Caso contrário, informe seu e-mail e peça um novo link." : "Sua conta ainda aguarda a confirmação do e-mail. Abra o link que enviamos ou peça um novo."}<button type="button" disabled={resending} className="mt-2 block font-semibold text-primary underline disabled:opacity-60" onClick={() => void resendConfirmation(email || pendingEmail || "")}>{resending ? "Enviando…" : "Reenviar e-mail de confirmação"}</button></div>}
              <form onSubmit={onSubmit} onInvalid={localizeInvalidInput} onInput={e => { if (e.target instanceof HTMLInputElement) e.target.setCustomValidity(""); }} className="mt-6 grid gap-4">
                {mode === "cadastro" && (
                  <div className="grid gap-1.5">
                    <Label htmlFor="name">Seu nome</Label>
                    <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                  </div>
                )}
                <div className="grid gap-1.5">
                  <Label htmlFor="email">E-mail</Label>
                  <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                </div>
                {mode !== "esqueci" && (
                  <div className="grid gap-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Senha</Label>
                      {mode === "entrar" && (
                        <button type="button" className="text-xs font-semibold text-primary" onClick={() => setMode("esqueci")}>
                          Esqueci a senha
                        </button>
                      )}
                    </div>
                    <Input
                      id="password"
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete={mode === "cadastro" ? "new-password" : "current-password"}
                    />
                  </div>
                )}
                <Button type="submit" size="lg" disabled={busy || (mode === "cadastro" && !accepted)} className="mt-2 w-full">
                  {busy ? "Aguarde…" : mode === "cadastro" ? "Criar conta grátis" : mode === "entrar" ? "Entrar" : "Enviar link"}
                </Button>
              </form>
              <p className="mt-6 text-center text-sm text-muted-foreground">
                {mode === "cadastro" ? "Já tem conta? " : mode === "entrar" ? "Ainda não tem conta? " : "Lembrou a senha? "}
                <button
                  type="button"
                  className="font-semibold text-primary"
                  onClick={() => { setAccepted(false); sessionStorage.removeItem(AKEY); setMode(mode === "entrar" ? "cadastro" : "entrar"); }}
                >
                  {mode === "entrar" ? "Criar conta" : "Entrar"}
                </button>
              </p>
            </>
          )}
          <div className="mt-8 space-y-3"><p className="text-center text-xs text-muted-foreground">Antes de criar sua conta, consulte as condições e como seus dados são tratados.</p><LegalLinks /></div>
        </div>
      </div>
      <div className="hidden items-center justify-center bg-gradient-deep p-12 lg:flex">
        <div className="w-full max-w-md">
          <HeroMock />
          <p className="mt-14 text-center font-display text-2xl font-semibold text-deep-foreground">
            Salário, cartões e contas da casa em um só lugar.
          </p>
        </div>
      </div>
    </div>
  );
}
