/** Check-in lists, guests per stay, breakfast control and guest document rules. */
export type StayRes = { id: string; status: string; check_in: string; check_out: string; adults: number; children: number };
export type StayGuest = { id: string; reservation_id: string; full_name: string; breakfast: boolean };

export const expectedGuests = (r: Pick<StayRes, "adults" | "children">) => Number(r.adults) + Number(r.children);
export const missingGuests = (r: Pick<StayRes, "adults" | "children">, registered: number) => Math.max(0, expectedGuests(r) - registered);

export function checkinGroups<T extends StayRes>(res: T[], today: string) {
  const by = (a: T, b: T) => a.check_in.localeCompare(b.check_in) || a.id.localeCompare(b.id);
  const booked = res.filter(r => r.status === "booked");
  const inHouse = res.filter(r => r.status === "checked_in");
  return {
    late: booked.filter(r => r.check_in < today).sort(by),
    today: booked.filter(r => r.check_in === today).sort(by),
    upcoming: booked.filter(r => r.check_in > today).sort(by),
    inHouse: [...inHouse].sort((a, b) => a.check_out.localeCompare(b.check_out) || a.id.localeCompare(b.id)),
    departures: inHouse.filter(r => r.check_out <= today),
  };
}

/** Breakfast is for whoever slept the night before: in-house stays, plus stays that left on that same day. */
export function breakfastOn(r: StayRes, day: string) {
  if (r.status === "checked_in") return r.check_in < day && day <= r.check_out;
  return r.status === "checked_out" && r.check_in < day && r.check_out === day;
}
export function breakfastList<R extends StayRes, G extends StayGuest>(res: R[], guests: G[], served: Set<string>, day: string) {
  const eligible = new Map(res.filter(r => breakfastOn(r, day)).map(r => [r.id, r]));
  return guests.filter(g => g.breakfast && eligible.has(g.reservation_id))
    .map(g => ({ guest: g, reservation: eligible.get(g.reservation_id)!, served: served.has(g.id) }))
    .sort((a, b) => a.guest.full_name.localeCompare(b.guest.full_name, "pt-BR"));
}
export function breakfastTotals(list: { served: boolean }[]) {
  const served = list.filter(x => x.served).length;
  return { expected: list.length, served, pending: list.length - served };
}

export const DOC_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };
export const DOC_MAX_BYTES = 5 * 1024 * 1024;
export const DOC_MAX_PER_LINK = 6;
export const DOC_ACCEPT = Object.keys(DOC_TYPES).join(",");
export function docProblem(file: { type: string; size: number }): string | null {
  if (!DOC_TYPES[file.type]) return "Envie uma foto (JPG, PNG ou WebP) ou um PDF.";
  if (file.size <= 0) return "O arquivo está vazio.";
  if (file.size > DOC_MAX_BYTES) return "O arquivo passa de 5 MB.";
  return null;
}
/** Confirms the first bytes match the declared type, so a renamed file is refused. */
export function docSignatureOk(mime: string, head: Uint8Array): boolean {
  const at = (i: number) => head[i] ?? -1;
  if (mime === "image/jpeg") return at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff;
  if (mime === "image/png") return at(0) === 0x89 && at(1) === 0x50 && at(2) === 0x4e && at(3) === 0x47;
  if (mime === "application/pdf") return at(0) === 0x25 && at(1) === 0x50 && at(2) === 0x44 && at(3) === 0x46;
  if (mime === "image/webp") return at(0) === 0x52 && at(1) === 0x49 && at(2) === 0x46 && at(3) === 0x46 && at(8) === 0x57 && at(9) === 0x45 && at(10) === 0x42 && at(11) === 0x50;
  return false;
}
