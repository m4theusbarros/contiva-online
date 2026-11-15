import { describe, expect, it } from "vitest";
import { aiActionsSchema } from "./ai-actions";

describe("validação das ações da IA", () => {
  const account = { tipo: "conta", nome: "Luz", valor: 180, dia: 12, categoria: "Moradia", casa: true };
  it("aceita a conta de luz válida antes da confirmação", () => {
    expect(aiActionsSchema.parse({ acoes: [account], duvida: "" }).acoes[0]).toEqual(account);
  });
  it("recusa valores financeiros infinitos", () => {
    expect(aiActionsSchema.safeParse({ acoes: [{ ...account, valor: Infinity }], duvida: "" }).success).toBe(false);
  });
  it("recusa dia de vencimento fora de 1 a 31", () => {
    expect(aiActionsSchema.safeParse({ acoes: [{ ...account, dia: 32 }], duvida: "" }).success).toBe(false);
  });
  it("recusa operações desconhecidas que poderiam apagar dados", () => {
    expect(aiActionsSchema.safeParse({ acoes: [{ tipo: "delete", valor: 10 }], duvida: "" }).success).toBe(false);
  });
  it("recusa parcelas fracionadas e mês inválido", () => {
    const purchase = { tipo: "compra_cartao", nome: "Tênis", cartao: "Nubank", valor: 600, valor_eh: "total", parcelas: 1.5, mes_inicio: "2026-13" };
    expect(aiActionsSchema.safeParse({ acoes: [purchase], duvida: "" }).success).toBe(false);
  });
});