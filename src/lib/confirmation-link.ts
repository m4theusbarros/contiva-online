export type ConfirmationLinkState = "confirmed" | "failed" | null;

/** Reads what the e-mail confirmation link brought back to /auth (query and fragment). */
export function confirmationLinkState(search: string, hash: string): ConfirmationLinkState {
  const query = new URLSearchParams(search);
  const fragment = new URLSearchParams(hash.replace(/^#/, ""));
  if (query.has("error") || query.has("error_code") || fragment.has("error") || fragment.has("error_code")) return "failed";
  if (fragment.get("type") === "signup" && fragment.has("access_token")) return "confirmed";
  return null;
}
