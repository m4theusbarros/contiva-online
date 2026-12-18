import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const profileOptions = (id: string) => queryOptions({
  queryKey: ["profile", id],
  queryFn: async () => {
    const { data, error } = await supabase.from("profiles").select("name, avatar_data, plan, trial_ends_at").eq("id", id).maybeSingle();
    if (error) throw error;
    return data;
  },
});

export async function signOutAccount(queryClient: QueryClient) {
  await queryClient.cancelQueries();
  queryClient.clear();
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error("Não foi possível sair da conta. Tente novamente.");
  sessionStorage.removeItem("ctv_after_login");
  sessionStorage.removeItem("ctv_pending_explicit_acceptance");
}
