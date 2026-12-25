import { z } from "zod";

export const TERMS_VERSION = "2026-11-16";
export const acceptanceSchema = z.object({
  service: z.enum(["finance", "restaurant", "hospitality", "barbershop"]),
  version: z.literal(TERMS_VERSION),
  accepted: z.literal(true),
});

export function signupAcceptance(service: unknown, accepted: boolean) {
  const value = acceptanceSchema.extend({ service: z.enum(["account", "finance", "restaurant", "hospitality", "barbershop"]) }).parse({ service: service === undefined ? "account" : service, version: TERMS_VERSION, accepted });
  return { terms_accepted: value.accepted, terms_version: value.version, terms_service: value.service };
}