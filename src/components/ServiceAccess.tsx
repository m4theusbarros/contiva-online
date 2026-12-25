import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getPaddleEnvironment } from "@/lib/paddle";
import { Button } from "@/components/ui/button";
import { ServiceTrialButton } from "@/components/ServiceTrialButton";
import { TrialNotice } from "@/components/TrialNotice";
import { useTrialDays } from "@/lib/use-trial-days";

export function ServiceAccess({ org, service, children }: { org: string; service: "restaurant" | "hospitality" | "barbershop"; children: ReactNode }) {
  const access = useQuery({ queryKey: ["service-access", org, service, getPaddleEnvironment()], queryFn: async () => {
    const organization = await supabase.from("organizations").select("kind").eq("id", org).maybeSingle();
    if (organization.error) throw organization.error;
    if (organization.data?.kind !== service) return { status: "none", endsAt: null };
    const result = await supabase.rpc("org_service_access", { _org: org, _env: getPaddleEnvironment() });
    if (result.error) throw result.error;
    const deadline = await supabase.rpc("org_trial_ends_at", { _org: org });
    if (deadline.error) throw deadline.error;
    if (result.data === "expired") {
      const own = await supabase.from("service_entitlements").select("service").eq("service", service);
      if (own.error) throw own.error;
      const { data } = await supabase.auth.getUser();
      const owner = await supabase.from("organization_members").select("role").eq("org_id", org).eq("user_id", data.user?.id ?? "00000000-0000-0000-0000-000000000000").maybeSingle();
      if (owner.error) throw owner.error;
      if (!own.data?.length && owner.data?.role === "owner") return { status: "not_started", endsAt: null };
    }
    return { status: result.data, endsAt: deadline.data };
  }, refetchInterval: 60_000 });
  const days = useTrialDays(access.data?.endsAt);
  const status = access.data?.status === "trial" && days === 0 ? "expired" : access.data?.status;
  if (access.isPending) return <main className="p-6 text-muted-foreground">Conferindo acesso…</main>;
  if (status === "paid" || status === "trial") return <>{status === "trial" && <TrialNotice endsAt={access.data?.endsAt ?? null} service={service} />}{children}</>;
  const label = service === "barbershop" ? "Barbearia" : service === "restaurant" ? "Restaurante" : "Hospedagem";
  return <main className="mx-auto max-w-3xl space-y-4 p-6"><h1 className="text-2xl font-bold">{label}</h1><p>{access.error ? "Não foi possível conferir seu acesso." : status === "not_started" ? `Seu teste grátis de ${label} ainda não começou.` : status === "expired" ? `Seu acesso de ${label} terminou. Assine um plano mensal ou anual para continuar. Seus dados estão guardados; assinaturas dos outros serviços não liberam este acesso.` : "Você não tem acesso a esta empresa."}</p><div className="flex flex-wrap gap-3">{status === "not_started" && <ServiceTrialButton service={service} />}<Button asChild><Link to={service === "barbershop" ? "/planos-barbearia" : service === "restaurant" ? "/planos-restaurante" : "/planos-hospedagem"}>Assinar mensal ou anual</Link></Button><Button asChild variant="outline"><Link to="/empresas">Minhas empresas</Link></Button>{access.error && <Button variant="outline" onClick={() => void access.refetch()}>Tentar novamente</Button>}</div></main>;
}