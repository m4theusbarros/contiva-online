import { defineTool } from "@lovable.dev/mcp-js";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "get_my_finances",
  title: "Ver minhas finanças",
  description: "Returns the signed-in user's Contiva finance data (personal data and shared household data) as JSON.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_args, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const sb = supabaseForUser(ctx);
    const [u, h, a] = await Promise.all([
      sb.from("user_data").select("data").maybeSingle(),
      sb.from("households").select("data").maybeSingle(),
      sb.rpc("my_access"),
    ]);
    const err = u.error ?? h.error ?? a.error;
    if (err) return { content: [{ type: "text", text: err.message }], isError: true };
    const out = { access: a.data ?? null, personal: u.data?.data ?? null, household: h.data?.data ?? null };
    return { content: [{ type: "text", text: JSON.stringify(out).slice(0, 200000) }] };
  },
});
