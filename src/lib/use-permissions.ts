import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { permsFromRows, type Perms } from "./permissions";

/** The signed-in member's own area restrictions for one company (empty = the role decides). */
export function useMyPerms(org: string): Perms | undefined {
  const q = useQuery({
    queryKey: ["my-perms", org],
    queryFn: async () => {
      const { data: s } = await supabase.auth.getSession();
      const uid = s.session?.user.id;
      if (!uid) return {} as Perms;
      const r = await supabase.from("org_member_permissions").select("area,can_view,can_create,can_edit,can_delete").eq("org_id", org).eq("user_id", uid);
      if (r.error) throw r.error;
      return permsFromRows(r.data ?? []);
    },
  });
  return q.data;
}
