import { describe, expect, it } from "vitest";
import { assertDocumentPath, assertRevision, documentRevision, documentWriteQueue, withHouseMembers } from "./document-sync";

describe("salvamento com revisão", () => {
  it("recusa acessar dados pessoais de outra conta", () => {
    expect(() => assertDocumentPath("data/users/other/dados", "self")).toThrow();
  });
  it("aceita apenas casa ou documento da própria conta", () => {
    expect(() => assertDocumentPath("casal/main", "self")).not.toThrow();
    expect(() => assertDocumentPath("data/users/self/dados", "self")).not.toThrow();
  });
  it("recusa gravação sem revisão", () => {
    expect(() => assertRevision(undefined, { saldo: 100 })).toThrow();
  });
  it("recusa revisão antiga depois de alteração de outro aparelho", () => {
    expect(() => assertRevision(documentRevision({ saldo: 100 }), { saldo: 200 })).toThrow();
  });
  it("compara objetos independentemente da ordem das propriedades", () => {
    expect(() => assertRevision(documentRevision({ a: 1, b: 2 }), { b: 2, a: 1 })).not.toThrow();
  });
  it("serializa dois salvamentos do mesmo documento", async () => {
    const queue = documentWriteQueue();
    const calls: number[] = [];
    await Promise.all([queue("p", async () => { await Promise.resolve(); calls.push(1); }), queue("p", async () => { calls.push(2); })]);
    expect(calls).toEqual([1, 2]);
  });
  it("uma falha não bloqueia a próxima solicitação", async () => {
    const queue = documentWriteQueue();
    await expect(queue("p", async () => { throw new Error("network"); })).rejects.toThrow();
    await expect(queue("p", async () => 2)).resolves.toBe(2);
  });
  it("a casa mostra o parceiro registrado no banco mesmo quando o documento ainda diz que está sozinho", () => {
    expect(withHouseMembers({ ownerId: "a", partnerId: "", metas: [] }, "a", "b")).toEqual({ ownerId: "a", partnerId: "b", metas: [] });
  });
  it("casa sem parceiro continua sozinha e documento vazio não é alterado", () => {
    expect(withHouseMembers({ ownerId: "a", partnerId: "x" }, "a", null)).toEqual({ ownerId: "a", partnerId: "" });
    expect(withHouseMembers(null, "a", "b")).toBeNull();
    expect(withHouseMembers({}, "a", "b")).toEqual({});
  });
});
