import { useQuery } from "@tanstack/react-query";
import { useSession } from "@/hooks/session-context";
import { profileOptions } from "@/lib/account-profile";
import { companyInitials } from "@/lib/company-logo";

export function AccountIdentity({ compact = false, large = false }: { compact?: boolean; large?: boolean }) {
  const { session } = useSession();
  const profile = useQuery({ ...profileOptions(session?.user.id ?? ""), enabled: Boolean(session) });
  const name = profile.data?.name?.trim() || "Minha conta";
  return <span className="flex min-w-0 items-center gap-3" data-testid="account-identity">
    <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary font-semibold text-primary ${large ? "h-16 w-16 text-2xl" : "h-9 w-9 text-sm"}`}>
      {profile.data?.avatar_data ? <img src={profile.data.avatar_data} alt={`Foto de ${name}`} width={large ? 64 : 36} height={large ? 64 : 36} className="h-full w-full object-cover" /> : <span aria-hidden="true">{companyInitials(name)}</span>}
    </span>
    {!compact && <span className="min-w-0"><span className="block truncate text-sm font-semibold">{name}</span><span className="block text-xs text-muted-foreground">Sua conta Contiva</span></span>}
  </span>;
}
