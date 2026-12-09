import { describe, expect, it } from "vitest";
import { breakfastList, breakfastOn, breakfastTotals, checkinGroups, docProblem, docSignatureOk, missingGuests } from "./checkins";
import { can, permsFromRows, permsSummary, togglePerm, AREAS, FULL } from "./permissions";

const res = (id: string, status: string, check_in: string, check_out: string, adults = 2, children = 0) => ({ id, status, check_in, check_out, adults, children });

describe("check-ins", () => {
  const list = [res("a", "booked", "2026-12-08", "2026-12-10"), res("b", "booked", "2026-12-09", "2026-12-11"), res("c", "booked", "2026-12-12", "2026-12-13"), res("d", "checked_in", "2026-12-07", "2026-12-09"), res("e", "cancelled", "2026-12-09", "2026-12-10"), res("f", "checked_in", "2026-12-08", "2026-12-12")];
  it("separa chegadas atrasadas, de hoje, próximas, hospedados e saídas do dia", () => {
    const g = checkinGroups(list, "2026-12-09");
    expect(g.late.map(r => r.id)).toEqual(["a"]);
    expect(g.today.map(r => r.id)).toEqual(["b"]);
    expect(g.upcoming.map(r => r.id)).toEqual(["c"]);
    expect(g.inHouse.map(r => r.id)).toEqual(["d", "f"]);
    expect(g.departures.map(r => r.id)).toEqual(["d"]);
  });
  it("conta quantas pessoas da reserva ainda faltam cadastrar", () => {
    expect(missingGuests({ adults: 2, children: 1 }, 1)).toBe(2);
    expect(missingGuests({ adults: 2, children: 0 }, 3)).toBe(0);
  });
});

describe("café da manhã", () => {
  it("vale para quem dormiu na noite anterior, inclusive no dia da saída", () => {
    const stay = res("x", "checked_in", "2026-12-08", "2026-12-10");
    expect(breakfastOn(stay, "2026-12-08")).toBe(false);
    expect(breakfastOn(stay, "2026-12-09")).toBe(true);
    expect(breakfastOn(stay, "2026-12-10")).toBe(true);
    expect(breakfastOn(stay, "2026-12-11")).toBe(false);
    expect(breakfastOn(res("y", "booked", "2026-12-08", "2026-12-10"), "2026-12-09")).toBe(false);
    expect(breakfastOn(res("z", "checked_out", "2026-12-08", "2026-12-10"), "2026-12-10")).toBe(true);
  });
  it("lista por pessoa, ignora quem não tem café incluso e soma servidos e pendentes", () => {
    const stays = [res("x", "checked_in", "2026-12-08", "2026-12-10"), res("y", "booked", "2026-12-09", "2026-12-10")];
    const guests = [{ id: "1", reservation_id: "x", full_name: "Bruno", breakfast: true }, { id: "2", reservation_id: "x", full_name: "Ana", breakfast: true }, { id: "3", reservation_id: "x", full_name: "Caio", breakfast: false }, { id: "4", reservation_id: "y", full_name: "Dora", breakfast: true }];
    const rows = breakfastList(stays, guests, new Set(["2"]), "2026-12-09");
    expect(rows.map(r => r.guest.full_name)).toEqual(["Ana", "Bruno"]);
    expect(breakfastTotals(rows)).toEqual({ expected: 2, served: 1, pending: 1 });
  });
});

describe("documentos de hóspedes", () => {
  it("aceita só foto ou PDF de até 5 MB", () => {
    expect(docProblem({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(docProblem({ type: "application/pdf", size: 5 * 1024 * 1024 })).toBeNull();
    expect(docProblem({ type: "application/pdf", size: 5 * 1024 * 1024 + 1 })).toMatch(/5 MB/);
    expect(docProblem({ type: "text/html", size: 10 })).toMatch(/foto/);
    expect(docProblem({ type: "image/svg+xml", size: 10 })).not.toBeNull();
  });
  it("recusa arquivo cujo conteúdo não corresponde ao tipo informado", () => {
    expect(docSignatureOk("application/pdf", new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]))).toBe(true);
    expect(docSignatureOk("image/png", new Uint8Array([0x25, 0x50, 0x44, 0x46]))).toBe(false);
    expect(docSignatureOk("image/jpeg", new Uint8Array([0x3c, 0x68, 0x74, 0x6d]))).toBe(false);
  });
});

describe("permissões por integrante", () => {
  it("sem configuração, vale o perfil; com restrição, só o que ficou marcado", () => {
    expect(can(undefined, "reservas", "delete")).toBe(true);
    const perms = permsFromRows([{ area: "reservas", can_view: true, can_create: true, can_edit: false, can_delete: false }, { area: "financeiro", can_view: false, can_create: true, can_edit: true, can_delete: true }]);
    expect(can(perms, "reservas", "create")).toBe(true);
    expect(can(perms, "reservas", "edit")).toBe(false);
    expect(can(perms, "financeiro")).toBe(false);
    expect(can(perms, "financeiro", "create")).toBe(false);
    expect(can(perms, "quartos", "edit")).toBe(true);
  });
  it("ocultar a área tira todas as ações e marcar uma ação volta a mostrar a área", () => {
    expect(togglePerm(FULL, "view", false)).toEqual({ view: false, create: false, edit: false, delete: false });
    expect(togglePerm({ view: false, create: false, edit: false, delete: false }, "edit", true)).toEqual({ view: true, create: false, edit: true, delete: false });
  });
  it("resume as restrições para a lista da equipe", () => {
    expect(permsSummary({}, AREAS.hospitality)).toBe("Acesso completo do perfil");
    expect(permsSummary({ financeiro: { view: false, create: false, edit: false, delete: false }, reservas: { view: true, create: true, edit: true, delete: false } }, AREAS.hospitality)).toBe("1 área(s) oculta(s) · 1 com restrição");
  });
});
