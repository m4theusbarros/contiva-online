import { describe, expect, it } from "vitest";
import { nights, resTotal, resBalance, occupancy, overlaps, roomNumbers, effectivePayments, roomSharedChanges, roomLabel, stayValid, stayOverlap } from "./hosp";
const r = { check_in: "2026-11-10", check_out: "2026-11-13", daily_rate: 200, discount: 50, fees: 30, status: "booked" };
describe("hospedagem", () => {
  it("saída 12h e entrada 14h permitem mesmo quarto no mesmo dia",()=>expect(stayOverlap({check_in:"2026-11-16",check_out:"2026-11-17",check_in_time:"14:00",check_out_time:"12:00"},{check_in:"2026-11-17",check_out:"2026-11-18",check_in_time:"14:00",check_out_time:"12:00"})).toBe(false));
  it("estadia no mesmo dia precisa saída posterior",()=>{expect(stayValid({check_in:"2026-11-16",check_out:"2026-11-16",check_in_time:"14:00",check_out_time:"18:00"})).toBe(true);expect(stayValid({check_in:"2026-11-16",check_out:"2026-11-16",check_in_time:"14:00",check_out_time:"12:00"})).toBe(false);});
  it("quarto gerado não repete o número na reserva", () => expect(roomLabel({name:"Quarto 1",number:"1"})).toBe("Quarto 1"));
  it("acomodação personalizada mantém número identificável", () => expect(roomLabel({name:"Suíte Mar",number:"2"})).toBe("Suíte Mar · nº 2"));
  it("aplica somente atributos alterados sem copiar identidade ou situação", () => expect(roomSharedChanges({name:"Quarto 1",number:"1",status:"available",beds:1,base_rate:100,category:"Quarto"},{name:"Suíte",number:"2",status:"occupied",beds:2,base_rate:100,category:"Quarto"})).toEqual({beds:2}));
  it("cadastra a quantidade escolhida sem reutilizar números existentes", () => expect(roomNumbers(3, ["1", "3"])).toEqual(["2", "4", "5"]));
  it("exige quantidade inteira positiva", () => { expect(() => roomNumbers(0, [])).toThrow(); expect(() => roomNumbers(1.5, [])).toThrow(); });
  it("conta diárias", () => expect(nights("2026-11-10", "2026-11-13")).toBe(3));
  it("total = diárias×valor − desconto + taxas + consumos", () => expect(resTotal(r, 40)).toBe(620));
  it("saldo desconta pagamentos e soma estornos", () => expect(resBalance(620, [{ kind: "payment", amount: 500 }, { kind: "refund", amount: 100 }])).toBe(220));
  it("pagamento integral zera o saldo sem resíduo decimal", () => expect(resBalance(0.3, [{ kind: "payment", amount: 0.1 }, { kind: "payment", amount: 0.2 }])).toBe(0));
  it("correção substitui valor e taxa sem duplicar recebimento", () => {
    const rows = [{ id: "old", kind: "payment", amount: 100, fee: 3 }, { id: "reverse", kind: "refund", amount: 100, fee: 0 }, { id: "new", kind: "payment", amount: 150, fee: 2 }];
    const active = effectivePayments(rows, [{ original_id: "old", reversal_id: "reverse" }]);
    expect(resBalance(150, active)).toBe(0); expect(active.reduce((s,p) => s+p.fee, 0)).toBe(2);
  });
  it("saída no mesmo dia da entrada de outra não conflita", () => expect(overlaps(r, { check_in: "2026-11-13", check_out: "2026-11-15" })).toBe(false));
  it("datas sobrepostas conflitam", () => expect(overlaps(r, { check_in: "2026-11-12", check_out: "2026-11-15" })).toBe(true));
  it("ocupação ignora canceladas", () => expect(occupancy([r, { ...r, status: "cancelled" }], 2, "2026-11-10", "2026-11-13")).toBe(0.5));
});
