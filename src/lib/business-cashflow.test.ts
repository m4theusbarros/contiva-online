import { expect, it } from "vitest";
import { cashMovements, cashSummary, cashProjection, cashBalance } from "./business-cashflow";
const entry = { id: "1", kind: "receivable", status: "settled", amount: 100, description: "Recebimento", due_on: "2026-11-19", settled_at: "2026-11-20T12:00:00Z", method: "Pix" };
it("saldo do dia usa liquidação e não vencimento ou cancelamento", () => {
  const m = cashMovements([entry,{...entry,id:"2",kind:"payable",amount:30},{...entry,id:"3",status:"pending",amount:200},{...entry,id:"4",status:"cancelled",amount:999}]);
  expect(cashSummary(m,"2026-11-20","2026-11-20","2026-11-20")).toMatchObject({today:70,daily:70,start:0,actualIn:100,actualOut:30});
});
it("previsto não é realizado e projeção acumula os próximos dias em centavos", () => {
  const m=cashMovements([entry,{...entry,id:"2",status:"pending",settled_at:null,amount:20.10,due_on:"2026-11-21"},{...entry,id:"3",status:"pending",settled_at:null,kind:"payable",amount:10.05,due_on:"2026-11-22"}]);
  expect(cashSummary(m,"2026-11-20","2026-11-20","2026-11-22")).toMatchObject({actualIn:100,pendingIn:20.1,pendingOut:10.05,end:100});
  expect(cashProjection(m,"2026-11-20",3).map(r=>r.balance)).toEqual([100,120.1,110.05]);
});
it("vencidos ficam separados e não são presumidos como recebidos hoje",()=>{
  const m=cashMovements([entry,{...entry,id:"2",status:"pending",settled_at:null,amount:999,due_on:"2026-11-18"}]);
  expect(cashSummary(m,"2026-11-20","2026-11-20","2026-11-22").overdue).toHaveLength(1);
  expect(cashProjection(m,"2026-11-20",3).at(-1)?.balance).toBe(100);
});
it("Hospedagem inclui pagamentos líquidos, despesas e saldo restante da reserva sem duplicar contas",()=>{
  const m=cashMovements([{...entry,kind:"payable",amount:20}],{payments:[{id:"p",reservation_id:"r",kind:"payment",method:"Pix",amount:100,fee:3,paid_at:"2026-11-20T12:00:00Z"}],corrections:[],expenses:[{id:"e",description:"Lavanderia",category:"Limpeza",amount:10,spent_on:"2026-11-20"}],reservations:[{id:"r",check_in:"2026-11-20",check_out:"2026-11-22",daily_rate:100,discount:0,fees:0,status:"booked"}],charges:[]});
  expect(cashBalance(m.filter(m=>m.state==="actual"))).toBe(67);
  expect(m.find(m=>m.id==="reservation:r")?.amount).toBe(100);
  expect(cashProjection(m,"2026-11-20",3).at(-1)?.balance).toBe(167);
});
it("correções e estornos preservam caixa e não projetam reservas canceladas",()=>{
 const p={reservation_id:"r",method:"Pix",fee:0,paid_at:"2026-11-20T12:00:00Z"};
 const m=cashMovements([],{payments:[{...p,id:"old",kind:"payment",amount:100},{...p,id:"rev",kind:"refund",amount:100},{...p,id:"new",kind:"payment",amount:150},{...p,id:"refund",kind:"refund",amount:20}],corrections:[{original_id:"old",reversal_id:"rev"}],expenses:[],reservations:[{id:"r",check_in:"2026-11-20",check_out:"2026-11-21",daily_rate:100,discount:0,fees:0,status:"cancelled"}],charges:[]});
 expect(cashBalance(m)).toBe(130);expect(m.filter(m=>m.state==="pending")).toEqual([]);
});
it("saldo anterior traz movimentos históricos e projeção cruza o mês",()=>{
 const m=cashMovements([{...entry,settled_at:"2026-10-30T12:00:00Z"},{...entry,id:"2",status:"pending",settled_at:null,amount:50,due_on:"2026-12-01"}]);
 expect(cashSummary(m,"2026-11-20","2026-11-01","2026-11-20")).toMatchObject({start:100,today:100,end:100});
 for(const days of [7,14,30]){const result=cashProjection(m,"2026-11-20",days);expect(result).toHaveLength(days);expect(result.at(-1)?.balance).toBe(days===7?100:150);}
});
import { restaurantSales, dueAlerts } from "./business-cashflow";
describe("Etapa 7", () => {
  it("turns only closed orders into realized income on the closing date, in cents", () => {
    const s = restaurantSales([{ id: "o1", status: "closed", created_at: "2026-11-01T10:00:00Z", closed_at: "2026-11-02T01:00:00Z" }, { id: "o2", status: "cancelled", created_at: "2026-11-01", closed_at: null }], [{ order_id: "o1", quantity: 3, unit_price: 0.1 }, { order_id: "o2", quantity: 1, unit_price: 50 }]);
    expect(s).toHaveLength(1);
    expect(s[0]).toMatchObject({ date: "2026-11-02", amount: 0.3, direction: "in", state: "actual" });
  });
  it("alerts pending accounts overdue or due within 3 days, most urgent first", () => {
    const mv = (id: string, date: string, state: "pending" | "actual" = "pending", source = "Contas") => ({ id, date, description: id, direction: "out" as const, amount: 10, state, source });
    const a = dueAlerts([mv("late", "2026-11-25"), mv("today", "2026-11-28"), mv("in3", "2026-12-01"), mv("in4", "2026-12-02"), mv("paid", "2026-11-27", "actual"), mv("res", "2026-11-28", "pending", "Reserva")], "2026-11-28");
    expect(a.map(x => [x.id, x.days])).toEqual([["late", -3], ["today", 0], ["in3", 3]]);
  });
});
