/** Reads the public summary of a pre-check-in link (company name and stay dates only). */
export async function fetchGuestLinkInfo(token: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.rpc("hosp_guest_link_info", { _token: token });
  if (error) { console.error("guest link lookup failed", error.code); throw new Error("Link indisponível."); }
  const row = data as { name?: unknown; check_in?: unknown; check_out?: unknown; submitted?: unknown } | null;
  if (!row || typeof row.name !== "string" || typeof row.check_in !== "string" || typeof row.check_out !== "string") return null;
  return { name: row.name, check_in: row.check_in, check_out: row.check_out, submitted: row.submitted === true };
}

/** Stores one pre-check-in attachment in the private bucket; the database re-checks the link and the per-link limit. */
export async function storeGuestDocument(token: string, file: File, name: string, mime: string): Promise<{ ok: boolean; error?: string }> {
  const { DOC_TYPES, DOC_MAX_BYTES, docSignatureOk } = await import("./checkins");
  const ext = DOC_TYPES[mime];
  if (!ext || file.size <= 0 || file.size > DOC_MAX_BYTES) return { ok: false, error: "Arquivo não aceito." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!docSignatureOk(mime, bytes.subarray(0, 16))) return { ok: false, error: "O conteúdo do arquivo não corresponde ao tipo informado." };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin = supabaseAdmin as any;
  const target = await admin.rpc("hosp_guest_link_target", { _token: token });
  const where = target.data as { org_id?: unknown; reservation_id?: unknown } | null;
  if (target.error || !where || typeof where.org_id !== "string" || typeof where.reservation_id !== "string") return { ok: false, error: "Este link não aceita mais anexos." };
  const path = `${where.org_id}/${where.reservation_id}/${crypto.randomUUID()}.${ext}`;
  const up = await admin.storage.from("hosp-documents").upload(path, bytes, { contentType: mime, upsert: false });
  if (up.error) { console.error("guest document upload failed"); return { ok: false, error: "Não foi possível enviar o arquivo." }; }
  const saved = await admin.rpc("hosp_guest_link_add_document", { _token: token, _path: path, _file_name: name.replace(/[^\p{L}\p{N} ._-]/gu, "_").slice(0, 200) || "documento", _mime: mime, _size: file.size });
  if (saved.error) { await admin.storage.from("hosp-documents").remove([path]); return { ok: false, error: "Este link não aceita mais anexos." }; }
  return { ok: true };
}
