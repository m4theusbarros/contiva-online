import { BedDouble, LoaderCircle, PiggyBank, UtensilsCrossed, Scissors } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { SERVICE_NAMES, type Service } from "@/lib/services";

export function ServiceTransition({ service }: { service?: Service | undefined }) {
  const Icon = service === "barbershop" ? Scissors : service === "hospitality" ? BedDouble : service === "restaurant" ? UtensilsCrossed : PiggyBank;
  return <main className="flex min-h-[70vh] flex-col items-center justify-center gap-5 bg-background px-6 text-center" role="status" aria-live="polite">
    <Logo />
    <div className="flex items-center gap-3 text-primary"><Icon className="h-8 w-8" /><LoaderCircle className="h-5 w-5 animate-spin motion-reduce:animate-none" /></div>
    <h1 className="text-2xl font-semibold">{service ? `Abrindo ${SERVICE_NAMES[service]}` : "Abrindo sua conta"}</h1>
  </main>;
}