export function canEditReservation(role: string | null, status: string) {
  return ["owner", "manager", "operator"].includes(role ?? "") &&
    (["booked", "checked_in"].includes(status) || (status === "checked_out" && ["owner", "manager"].includes(role ?? "")));
}

export function canRemoveReservation(role: string | null, status: string) {
  return ["owner", "manager"].includes(role ?? "") && ["booked", "checked_in", "checked_out"].includes(status);
}