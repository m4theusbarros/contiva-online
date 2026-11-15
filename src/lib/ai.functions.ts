import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { aiActionsSchema } from "./ai-actions";

// Assistant used by the finance app ("Comprei um tênis de R$ 600 em 3x...").
// Returns the JSON text the app's prompt asks for ({ acoes, duvida }); the caller parses it.
const AI_DISABLED = true;

export const aiJson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ prompt: z.string().min(1).max(20000) }).parse(input))
  .handler(async ({ data, context }) => {
    // Assistente de IA desativado para todos, para evitar gastos.
    if (AI_DISABLED) throw new Error("O assistente de IA está desativado no momento.");
    const environment = import.meta.env["VITE_PAYMENTS_CLIENT_TOKEN"]?.startsWith("test_") ? "sandbox" : "live";
    const { data: access, error } = await context.supabase.rpc("my_access", { check_env: environment });
    if (error || (access !== "paid" && access !== "trial")) {
      throw new Error("Seu acesso à IA não está disponível. Verifique sua assinatura.");
    }
    const { generateResponse, GatewayError } = await import("@lovable.dev/ai-gateway");
    try {
      const res = await generateResponse({
        model: "openai/gpt-6-astra",
        instructions:
          "Você é o assistente financeiro da Contiva. Responda sempre e somente com um objeto JSON válido, sem texto extra.",
        input: [
          {
            role: "user",
            content: data.prompt + "\n\nResponda apenas com JSON.",
          },
        ],
        text: { format: { type: "json_object" } },
      });
      let text = "";
      for (const item of (res as { output?: Array<{ type: string; content?: Array<{ type: string; text?: string }> }> }).output ?? []) {
        if (item.type !== "message") continue;
        for (const c of item.content ?? []) if (c.type === "output_text" && c.text) text += c.text;
      }
      try {
        return JSON.stringify(aiActionsSchema.parse(JSON.parse(text)));
      } catch {
        return JSON.stringify({ acoes: [], duvida: "Não consegui entender. Pode reformular com valor, cartão e parcelas?" });
      }
    } catch (e) {
      if (e instanceof GatewayError) {
        console.error("AI gateway error", e.code, e.httpStatus);
        return JSON.stringify({ acoes: [], duvida: "O assistente está indisponível agora. Tente de novo em instantes." });
      }
      throw e;
    }
  });
