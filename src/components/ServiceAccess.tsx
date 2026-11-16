import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getPaddleEnvironment } from "@/lib/paddle";
import { Button } from "@/components/ui/button";

export function ServiceAccess({ org, service, children }: { org: string; service: "restaurant" | "hospitality"; children: ReactNode }) {
  const access = useQuery({ queryKey: ["service-access", org, service, getPaddleEnvironment()], queryFn: async () => {
    const organization = await supabase.from("organizations").select("kind").eq("id", org).maybeSingle();
    if (organization.error) throw organization.error;
    if (organization.data?.kind !== service) return "none";
    const result = await supabase.rpc("org_service_access", { _org: org, _env: getPaddleEnvironment() });
    if (result.error) throw result.error;
    return result.data;
  } });
  if (access.isPending) return <main className="p-6 text-muted-foreground">Conferindo acesso…</main>;
  if (access.data === "paid" || access.data === "trial") return children;
  const label = service === "restaurant" ? "Restaurante" : "Hospedagem";
  return <main className="mx-auto max-w-3xl space-y-4 p-6"><h1 className="text-2xl font-bold">{label}</h1><p>{access.error ? "Não foi possível conferir seu acesso." : access.data === "expired" ? `O teste grátis desta empresa terminou. É necessária uma assinatura de ${label}; assinaturas dos outros serviços não liberam este acesso.` : "Você não tem acesso a esta empresa."}</p><div className="flex flex-wrap gap-3"><Button asChild><Link to={service === "restaurant" ? "/planos-restaurante" : "/planos-hospedagem"}>Ver plano de {label}</Link></Button><Button asChild variant="outline"><Link to="/empresas">Minhas empresas</Link></Button>{access.error && <Button variant="outline" onClick={() => void access.refetch()}>Tentar novamente</Button>}</div></main>;
}