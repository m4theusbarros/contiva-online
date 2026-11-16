import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it } from "vitest";

// Exercise the synchronization code shipped in the finance iframe, not a duplicate.
const html = readFileSync("public/financas/app.html", "utf8");
const sync = html.slice(html.indexOf("function syncError("), html.indexOf('window.addEventListener("online"'));
function setup(write: (data: unknown) => Promise<void>) {
  const shared = { meses: { "2026-10": { sa: 2500, sb: 1500 }, "2026-11": { sa: 3300, sb: 2200 }, "2026-12": { sa: 4000, sb: 3500 } } };
  const context = vm.createContext({ shared, setTimeout, clearTimeout, window: { ctv: {} }, SY: true, conflicted: false, activeWrite: null, busy: false, tm: undefined, lastS: "", lastP: "{}", toShared: () => shared, toPriv: () => ({}), sRef: { set: write }, pRef: { set: async () => {} }, setSync: () => {} });
  vm.runInContext(sync, context);
  return { context, shared, flush: context["flushSync"] as () => Promise<void> };
}
describe("salvar antes de sair de Finanças", () => {
  it("grava salário e preserva os meses vizinhos mesmo antes do debounce", async () => {
    let persisted: unknown;
    const { context, shared, flush } = setup(async data => { persisted = data; });
    vm.runInContext("push()", context);
    await flush();
    expect(persisted).toEqual(shared);
    expect(JSON.parse(String(context["lastS"])).meses["2026-11"].sa).toBe(3300);
  });
  it("aguarda gravação em andamento e salva a alteração mais recente", async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>(resolve => { release = resolve; });
    const persisted: unknown[] = [];
    const { shared, flush } = setup(async data => { persisted.push(data); if (persisted.length === 1) await gate; });
    const first = flush();
    shared.meses["2026-11"].sb = 2400;
    const leaving = flush();
    release();
    await Promise.all([first, leaving]);
    expect(persisted).toHaveLength(2);
    expect(persisted[1]).toEqual(shared);
    expect(shared.meses["2026-10"].sb).toBe(1500);
    expect(shared.meses["2026-12"].sb).toBe(3500);
  });
  it("recusa sair quando a gravação falha, permitindo tentar novamente", async () => {
    let fail = true;
    const { flush, context } = setup(async () => { if (fail) throw new Error("offline"); });
    await expect(flush()).rejects.toThrow("offline");
    expect(context["lastS"]).toBe("");
    fail = false;
    await expect(flush()).resolves.toBeUndefined();
  });
});