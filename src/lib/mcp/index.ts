import { auth, defineMcp } from "@lovable.dev/mcp-js";
import getFinances from "./tools/get-finances";

const projectRef = import.meta.env["VITE_SUPABASE_PROJECT_ID"] ?? "project-ref-unset";

export default defineMcp({
  name: "contiva",
  title: "Contiva",
  version: "0.1.0",
  instructions: "Tools for Contiva, a personal and couple finance app. Read the signed-in user's salaries, cards, bills and goals.",
  auth: auth.oauth.issuer({ issuer: `https://${projectRef}.supabase.co/auth/v1`, acceptedAudiences: "authenticated" }),
  tools: [getFinances],
});
