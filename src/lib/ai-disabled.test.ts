import { describe, it, expect, vi } from "vitest";
vi.mock("@tanstack/react-start",()=>({createServerFn:()=>({middleware:()=>({handler:(fn:()=>Promise<unknown>)=>fn})})}));
vi.mock("@/integrations/supabase/auth-middleware",()=>({requireSupabaseAuth:{}}));
import { aiJson } from "./ai.functions";
describe("legacy financial assistant disabled",()=>{
  it("always refuses execution",async()=>{await expect(aiJson()).rejects.toThrow("Recurso indisponível.");});
});