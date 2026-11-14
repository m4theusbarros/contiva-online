import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/site/Logo";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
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

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error("Não foi possível trocar a senha. Abra o link do e-mail de novo.");
      return;
    }
    toast.success("Senha atualizada!");
    navigate({ to: "/app" });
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
        <Button type="submit" size="lg" className="mt-6 w-full" disabled={busy}>
          {busy ? "Salvando…" : "Salvar senha"}
        </Button>
      </form>
    </div>
  );
}
