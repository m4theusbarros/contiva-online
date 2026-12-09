import { describe, expect, it } from "vitest";
import { canEditReservation, canRemoveReservation } from "./reservation-actions";

describe("ações do calendário", () => {
  it("dono e gerente editam reservas finalizadas", () => {
    expect(canEditReservation("owner", "checked_out")).toBe(true);
    expect(canEditReservation("manager", "checked_out")).toBe(true);
    expect(canEditReservation("operator", "checked_out")).toBe(false);
  });
  it("exclusão só permite reservas ainda não iniciadas por dono ou gerente", () => {
    expect(canRemoveReservation("owner", "booked")).toBe(true);
    expect(canRemoveReservation("manager", "booked")).toBe(true);
    for (const status of ["checked_in", "checked_out", "cancelled"]) expect(canRemoveReservation("owner", status)).toBe(false);
    for (const role of ["operator", "finance", "viewer", null]) expect(canRemoveReservation(role, "booked")).toBe(false);
  });
});