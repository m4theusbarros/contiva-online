/** Only allow canonical same-origin relative paths like "/convite/abc" (query/hash kept). */
export function safeRedirect(value: unknown, fallback = "/app"): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(value)) return fallback;
  const origin = "https://app.invalid";
  try {
    const t = new URL(value, origin);
    if (t.origin !== origin || t.pathname.startsWith("//")) return fallback;
    return t.pathname + t.search + t.hash;
  } catch {
    return fallback;
  }
}
