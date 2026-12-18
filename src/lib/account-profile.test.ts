import { beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";
const { signOut } = vi.hoisted(() => ({ signOut: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { signOut } } }));
import { signOutAccount } from "./account-profile";

describe("account sign-out", () => {
  beforeEach(() => { vi.clearAllMocks(); sessionStorage.clear(); });
  it("cancels private requests and clears cache before ending the session, then clears the pending destination", async () => {
    const order: string[] = [];
    const qc = new QueryClient();
    vi.spyOn(qc, "cancelQueries").mockImplementation(async () => { order.push("cancel"); });
    vi.spyOn(qc, "clear").mockImplementation(() => { order.push("clear"); });
    signOut.mockImplementation(async () => { order.push("sign-out"); return { error: null }; });
    sessionStorage.setItem("ctv_after_login", "/app");
    sessionStorage.setItem("ctv_pending_explicit_acceptance", "finance");
    await signOutAccount(qc);
    expect(order).toEqual(["cancel", "clear", "sign-out"]);
    expect(sessionStorage.getItem("ctv_after_login")).toBeNull();
    expect(sessionStorage.getItem("ctv_pending_explicit_acceptance")).toBeNull();
  });
  it("reports a failed sign-out instead of treating the session as closed", async () => {
    signOut.mockResolvedValue({ error: { message: "offline" } });
    await expect(signOutAccount(new QueryClient())).rejects.toThrow("Não foi possível sair da conta.");
  });
});
