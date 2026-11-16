import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it } from "vitest";

type Row = { d: Date; n: string; v: number; sourceId: string; s: number };
type IO = { parse: (s: string) => { rows: Row[]; rejected: number }; keys: (r: Row[], t: string) => string[]; csv: (r: unknown[][]) => string; dateOf: (s: string) => Date | null; category: (name: string, history?: {nome: string; cat: string}[]) => string; parsePDFLines: (lines: string[]) => {rows: Row[]; rejected: number} };
const context = vm.createContext({});
vm.runInContext(readFileSync("public/financas/papaparse.min.js", "utf8"), context);
vm.runInContext(readFileSync("public/financas/finance-io.js", "utf8"), context);
const io = context['ContivaIO'] as IO;

describe("importação e exportação financeira", () => {
  it("posto de gasolina é combustível", () => expect(io.category("PIX Posto de Gasolina Shell")).toBe("Combustível"));
  it("categoria desconhecida não inventa classificação", () => expect(io.category("Pix João 123")).toBe("Outros"));
  it("respeita categoria já escolhida para mesma descrição", () => expect(io.category("Posto Shell", [{nome:"Posto Shell", cat:"Transporte"}])).toBe("Transporte"));
  it("PDF mantém débitos e créditos e ignora saldo", () => {
    const result = io.parsePDFLines(["16/11/2026 Posto Shell -150,00", "16/11/2026 Salário 2.000,00 C", "16/11/2026 Mercado 35,90 D", "16/11/2026 Saldo final +1.000,00"]);
    expect(result.rows.map(r=>r.v)).toEqual([-150,2000,-35.9]);
  });
  it("PDF recusa movimento sem direção ou data válida", () => expect(io.parsePDFLines(["16/11/2026 Compra 150,00", "31/02/2026 Compra -10,00"]).rejected).toBe(2));
  it("preserva descrição CSV com separador entre aspas", () => {
    const result = io.parse('data;descrição;valor\n15/11/2026;"Mercado; bairro";-125,90');
    expect(result.rows[0]?.n).toBe("Mercado; bairro");
    expect(result.rows[0]?.v).toBe(-125.9);
  });
  it("recusa datas inexistentes sem normalizar para outro mês", () => {
    expect(io.dateOf("31/02/2026")).toBeNull();
    expect(io.parse('data;descrição;valor\n31/02/2026;Mercado;-10,00').rejected).toBe(1);
  });
  it("preserva identificador bancário OFX", () => {
    expect(io.parse('<OFX><STMTTRN><DTPOSTED>20261115<TRNAMT>-19.90<FITID>bank-123<MEMO>Mercado</STMTTRN>').rows[0]?.sourceId).toBe('bank-123');
  });
  it("reimportação tem as mesmas chaves e duas compras idênticas têm chaves distintas", () => {
    const rows = io.parse('data;descrição;valor\n15/11/2026;Mercado;-10,00\n15/11/2026;Mercado;-10,00').rows.map(r => ({ ...r, s: r.v }));
    const first = io.keys(rows, 'c');
    expect(io.keys(rows, 'c')).toEqual(first);
    expect(new Set(first).size).toBe(2);
    expect(io.keys(rows, 'card')).not.toEqual(first);
  });
  it("neutraliza fórmulas de planilha", () => {
    expect(io.csv([['=HYPERLINK("https://example.com")']])).toContain('"\'=HYPERLINK(""https://example.com"")"');
    expect(io.csv([['+cmd', '@SUM(1)', '-cmd']])).toContain('"\'+cmd";"\'@SUM(1)";"\'-cmd"');
  });
});