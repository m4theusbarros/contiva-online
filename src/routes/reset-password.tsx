import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/site/Logo";

export const Route = createFileRoute("/reset-password")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { name: "robots", content: "noindex" },
      { title: "Nova senha — Contiva" },
      { name: "description", content: "Crie uma nova senha para sua conta Contiva." },
      { property: "og:title", content: "Nova senha — Contiva" },
      { property: "og:description", content: "Crie uma nova senha para sua conta Contiva." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    setBusy(true);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        setMsg({ ok: false, text: "Este link expirou ou já foi usado. Peça um novo em \"Esqueci a senha\"." });
        return;
      }
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        const m = error.message.toLowerCase();
        setMsg({
          ok: false,
          text: m.includes("weak") || m.includes("easy to guess")
            ? "Essa senha é muito fácil de adivinhar. Escolha outra, com letras, números e símbolos."
            : m.includes("different")
              ? "A nova senha precisa ser diferente da atual."
              : m.includes("at least")
                ? "A senha precisa ter pelo menos 6 caracteres."
                : "Não foi possível trocar a senha. Peça um novo link em \"Esqueci a senha\".",
        });
        return;
      }
      setMsg({ ok: true, text: "Senha atualizada com sucesso! Abrindo seu painel…" });
      toast.success("Senha atualizada!");
      setTimeout(() => navigate({ to: "/app" }), 1500);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid-paper flex min-h-screen flex-col items-center justify-center px-5">
      <Logo className="mb-8" />
      <form onSubmit={onSubmit} className="w-full max-w-sm rounded-3xl border border-border bg-card p-8 shadow-soft">
        <h1 className="text-2xl font-bold">Crie uma nova senha</h1>
        <div className="mt-6 grid gap-1.5">
          <Label htmlFor="pw">Nova senha</Label>
          <Input id="pw" type="password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        </div>
        {msg && (
          <p role="status" className={msg.ok ? "mt-4 rounded-xl bg-secondary p-3 text-sm text-secondary-foreground" : "mt-4 rounded-xl bg-destructive/10 p-3 text-sm text-destructive"}>
            {msg.text}
          </p>
        )}
        <Button type="submit" size="lg" className="mt-6 w-full" disabled={busy}>
          {busy ? "Salvando…" : "Salvar senha"}
        </Button>
      </form>
    </div>
  );
}
