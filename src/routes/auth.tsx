import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { toast } from "sonner";
import "@lovable.dev/cloud-auth-js/styles.css";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/site/Logo";
import { LegalLinks } from "@/components/site/LegalLinks";
import { Checkbox } from "@/components/ui/checkbox";
import { acceptanceSchema, signupAcceptance, TERMS_VERSION } from "@/lib/terms-acceptance";
import { HeroMock } from "@/components/site/HeroMock";
import { useSession } from "@/hooks/session-context";
import { safeRedirect } from "@/lib/safe-redirect";
import { TRIAL_DAYS } from "@/lib/plans";
import { SERVICE_NAMES, serviceDestination, serviceFromRedirect, type Service } from "@/lib/services";
import { BedDouble, PiggyBank, UtensilsCrossed } from "lucide-react";
import { authErrorMessage, localizeInvalidInput } from "@/lib/auth-errors";

const search = z.object({
  modo: z.enum(["entrar", "cadastro"]).optional(),
  redirect: z.string().optional(),
  servico: z.enum(["finance", "restaurant", "hospitality"]).optional(),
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

function GoogleIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
  );
}

function AuthPage() {
  const { modo, redirect, servico } = Route.useSearch();
  const navigate = useNavigate();
  const { session, ready } = useSession();
  const [mode, setMode] = useState<"entrar" | "cadastro" | "esqueci">(modo ?? "entrar");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [service, setService] = useState<Service | undefined>(servico ?? serviceFromRedirect(redirect));
  const inferred = serviceFromRedirect(redirect);
  const target = service ? safeRedirect(!inferred || inferred === service ? redirect : undefined, serviceDestination(service)) : safeRedirect(redirect, "/conta");

  useEffect(() => {
    if (!ready || !session || !service) return;
    let cancelled = false;
    async function finish() {
      try {
        const pending = sessionStorage.getItem(AKEY);
        if (pending) {
          const value = acceptanceSchema.parse(JSON.parse(pending));
          const { error } = await supabase.rpc("record_terms_acceptance", { _service: value.service, _version: value.version, _accepted: value.accepted });
          if (error) throw error;
          const trial = await supabase.rpc("start_service_trial", { _service: value.service, _accepted: true });
          if (trial.error) throw trial.error;
          sessionStorage.removeItem(AKEY);
        }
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
  }, [ready, session, navigate, target, service]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "cadastro") {
        const terms = signupAcceptance(service, accepted);
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin, data: { name, ...terms } },
        });
        if (error) throw error;
        if (data.user && (data.user.identities ?? []).length === 0) {
          toast.error("Esse e-mail já tem uma conta. Clique em Entrar — ou use \"Esqueci a senha\" se criou a conta pelo Google ou Lovable.");
          setMode("entrar");
          return;
        }
        if (!data.session) setSent("Enviamos um link de confirmação para " + email + ". Abra seu e-mail para ativar a conta (pode levar alguns minutos — confira também o spam).");
      } else if (mode === "entrar") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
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

  async function social(provider: "google" | "lovable") {
    if (mode === "cadastro") {
      const value = acceptanceSchema.safeParse({ service, accepted, version: TERMS_VERSION });
      if (!value.success) { toast.error("Leia e aceite os Termos para criar sua conta."); return; }
      sessionStorage.setItem(AKEY, JSON.stringify(value.data));
    } else sessionStorage.removeItem(AKEY);
    sessionStorage.setItem(RKEY, target);
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/auth?servico=${service}` });
    if (result.error) { sessionStorage.removeItem(AKEY); toast.error("Não foi possível entrar agora. Tente de novo."); }
  }

  const title = mode === "cadastro" ? "Crie sua conta" : mode === "entrar" ? "Bem-vindo de volta" : "Recuperar senha";

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link to="/" aria-label="Contiva, início">
          <Logo />
        </Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="text-3xl font-bold">{service ? `${title} · ${SERVICE_NAMES[service]}` : "Qual serviço você quer acessar?"}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {mode === "cadastro"
              ? `Use tudo grátis por ${TRIAL_DAYS} dias.`
              : mode === "entrar"
                ? "Escolha o serviço da sua assinatura. Sua conta é a mesma; os acessos são independentes."
                : "Informe seu e-mail para receber o link."}
          </p>

          <div className="mt-6 grid gap-2" role="group" aria-label="Serviço de acesso">{([["finance", PiggyBank], ["restaurant", UtensilsCrossed], ["hospitality", BedDouble]] as const).map(([id, Icon]) => <Button key={id} variant={service === id ? "default" : "outline"} aria-pressed={service === id} disabled={busy} onClick={() => { setService(id); setAccepted(false); setSent(null); sessionStorage.removeItem(RKEY); sessionStorage.removeItem(AKEY); }}><Icon className="h-5 w-5" />{SERVICE_NAMES[id]}</Button>)}</div>

          {!service ? null : sent ? (
            <div className="mt-8 rounded-2xl border border-border bg-secondary p-5 text-sm text-secondary-foreground">
              {sent}
              <button type="button" className="mt-3 block font-semibold text-primary underline" onClick={() => { setSent(null); setMode("entrar"); }}>
                Voltar para entrar
              </button>
            </div>
          ) : (
            <>
              {mode === "cadastro" && <div className="mt-6 flex items-start gap-3"><Checkbox id="terms-acceptance" checked={accepted} onCheckedChange={(value) => setAccepted(value === true)} /><Label htmlFor="terms-acceptance" className="block text-sm leading-6">Li e aceito os <Link to="/termos" target="_blank" className="text-primary underline">Termos de Uso</Link> para {service ? SERVICE_NAMES[service] : "o serviço escolhido"}, versão {TERMS_VERSION}.</Label></div>}
              {mode !== "esqueci" && (
                <div className="mt-8 grid gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    className="h-11 w-full rounded-lg border-[#747775] bg-[#FFFFFF] text-[#1F1F1F] hover:bg-[#FFFFFF]"
                    onClick={() => social("google")}
                    disabled={busy || (mode === "cadastro" && !accepted)}
                  >
                    <GoogleIcon /> Continuar com Google
                  </Button>
                  <Button type="button" variant="outline" disabled={busy || (mode === "cadastro" && !accepted)} className="w-full" onClick={() => social("lovable")}>
                    Continuar com Lovable
                  </Button>
                  <div className="my-2 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="h-px flex-1 bg-border" /> ou com e-mail <span className="h-px flex-1 bg-border" />
                  </div>
                </div>
              )}
              <form onSubmit={onSubmit} onInvalid={localizeInvalidInput} onInput={e => { if (e.target instanceof HTMLInputElement) e.target.setCustomValidity(""); }} className="grid gap-4">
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
