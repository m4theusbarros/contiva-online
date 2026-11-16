import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { SERVICE_NAMES, type Service } from "@/lib/services";

export function ServiceTrialButton({ service }: { service: Service }) {
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  return <Button disabled={busy} onClick={async () => {
    if (busy) return;
    setBusy(true);
    try {
      const { error } = await supabase.rpc("start_service_trial", { _service: service, _accepted: true });
      if (error) { toast.error("Não foi possível iniciar o teste. Tente novamente."); return; }
      await qc.invalidateQueries();
      toast.success(`Teste de ${SERVICE_NAMES[service]} iniciado.`);
    } finally { setBusy(false); }
  }}>{busy ? "Aguarde…" : `Iniciar 7 dias grátis de ${SERVICE_NAMES[service]}`}</Button>;
}