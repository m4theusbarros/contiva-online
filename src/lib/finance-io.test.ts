// @vitest-environment node
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it } from "vitest";

type Row = { d: Date; n: string; v: number; sourceId: string; s: number };
type IO = { parse: (s: string) => { rows: Row[]; rejected: number }; keys: (r: Row[], t: string) => string[]; csv: (r: unknown[][]) => string; dateOf: (s: string) => Date | null };
const context = vm.createContext({});
vm.runInContext(readFileSync("public/financas/papaparse.min.js", "utf8"), context);
vm.runInContext(readFileSync("public/financas/finance-io.js", "utf8"), context);
const io = context['ContivaIO'] as IO;

describe("importação e exportação financeira", () => {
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