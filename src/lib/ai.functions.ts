import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
/** Compatibility endpoint: permanently refuses legacy calls without model access. */
export const aiJson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async () => { throw new Error("Recurso indisponível."); });
