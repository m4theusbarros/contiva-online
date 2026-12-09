import { describe, expect, it } from "vitest";
import { canEditReservation, canRemoveReservation } from "./reservation-actions";

describe("ações do calendário", () => {
  it("dono e gerente editam reservas finalizadas", () => {
    expect(canEditReservation("owner", "checked_out")).toBe(true);
    expect(canEditReservation("manager", "checked_out")).toBe(true);
    expect(canEditReservation("operator", "checked_out")).toBe(false);
  });
  it("dono e gerente excluem reservas antes e depois do check-in; canceladas não", () => {
    for (const status of ["booked", "checked_in", "checked_out"]) {
      expect(canRemoveReservation("owner", status)).toBe(true);
      expect(canRemoveReservation("manager", status)).toBe(true);
      for (const role of ["operator", "finance", "viewer", null]) expect(canRemoveReservation(role, status)).toBe(false);
    }
    expect(canRemoveReservation("owner", "cancelled")).toBe(false);
  });
});