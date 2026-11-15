import { z } from "zod";

const money = z.number().finite().nonnegative();
const positiveMoney = money.positive();
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const name = z.string().trim().min(1).max(240);
const installments = z.number().int().positive();
const day = z.number().int().min(1).max(31);
const action = z.discriminatedUnion("tipo", [
  z.object({ tipo: z.literal("resposta"), texto: z.string().max(20000) }),
  z.object({ tipo: z.literal("salario"), quem: z.enum(["eu", "parceiro"]), valor: money }),
  z.object({ tipo: z.literal("compra_cartao"), nome: name, cartao: name, valor: positiveMoney, valor_eh: z.enum(["total", "parcela"]), parcelas: installments, mes_inicio: month }),
  z.object({ tipo: z.literal("reembolso"), nome: name, valor: positiveMoney, valor_eh: z.enum(["total", "parcela"]), parcelas: installments, mes_inicio: month, dia: day }),
  z.object({ tipo: z.literal("conta"), nome: name, valor: positiveMoney, dia: day, categoria: z.enum(["Moradia", "Mercado", "Transporte", "Cartão", "Saúde", "Lazer", "Reserva", "Obra", "Outros"]), casa: z.boolean() }),
]);
export const aiActionsSchema = z.object({ acoes: z.array(action), duvida: z.string().max(20000) });