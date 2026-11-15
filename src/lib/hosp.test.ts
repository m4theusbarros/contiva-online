import { describe, expect, it } from "vitest";
import { nights, resTotal, resBalance, occupancy, overlaps, roomNumbers } from "./hosp";
const r = { check_in: "2026-11-10", check_out: "2026-11-13", daily_rate: 200, discount: 50, fees: 30, status: "booked" };
describe("hospedagem", () => {
  it("cadastra a quantidade escolhida sem reutilizar números existentes", () => expect(roomNumbers(3, ["1", "3"])).toEqual(["2", "4", "5"]));
  it("exige quantidade inteira positiva", () => { expect(() => roomNumbers(0, [])).toThrow(); expect(() => roomNumbers(1.5, [])).toThrow(); });
  it("conta diárias", () => expect(nights("2026-11-10", "2026-11-13")).toBe(3));
  it("total = diárias×valor − desconto + taxas + consumos", () => expect(resTotal(r, 40)).toBe(620));
  it("saldo desconta pagamentos e soma estornos", () => expect(resBalance(620, [{ kind: "payment", amount: 500 }, { kind: "refund", amount: 100 }])).toBe(220));
  it("saída no mesmo dia da entrada de outra não conflita", () => expect(overlaps(r, { check_in: "2026-11-13", check_out: "2026-11-15" })).toBe(false));
  it("datas sobrepostas conflitam", () => expect(overlaps(r, { check_in: "2026-11-12", check_out: "2026-11-15" })).toBe(true));
  it("ocupação ignora canceladas", () => expect(occupancy([r, { ...r, status: "cancelled" }], 2, "2026-11-10", "2026-11-13")).toBe(0.5));
});
