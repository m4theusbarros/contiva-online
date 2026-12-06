/** Reads the public summary of a pre-check-in link (company name and stay dates only). */
export async function fetchGuestLinkInfo(token: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.rpc("hosp_guest_link_info", { _token: token });
  if (error) { console.error("guest link lookup failed", error.code); throw new Error("Link indisponível."); }
  const row = data as { name?: unknown; check_in?: unknown; check_out?: unknown; submitted?: unknown } | null;
  if (!row || typeof row.name !== "string" || typeof row.check_in !== "string" || typeof row.check_out !== "string") return null;
  return { name: row.name, check_in: row.check_in, check_out: row.check_out, submitted: row.submitted === true };
}
