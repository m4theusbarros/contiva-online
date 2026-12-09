import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { fetchGuestLinkInfo, storeGuestDocument } from "./guest-link.server";
import { DOC_MAX_BYTES, DOC_TYPES } from "./checkins";

/** Public by design: the single-use token is the credential, and only the company name and stay dates are returned. */
export const getGuestLinkInfo = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token: z.string().regex(/^[a-f0-9]{64}$/) }).parse(d))
  .handler(async ({ data }) => fetchGuestLinkInfo(data.token));

/** Public by design: an open pre-check-in token may attach a few photos or PDFs to its own reservation, nothing else. */
export const uploadGuestDocument = createServerFn({ method: "POST" })
  .inputValidator((d) => {
    if (!(d instanceof FormData)) throw new Error("Envio inválido.");
    const file = d.get("file");
    if (!(file instanceof File)) throw new Error("Envio inválido.");
    const fields = z.object({
      token: z.string().regex(/^[a-f0-9]{64}$/),
      name: z.string().min(1).max(200),
      type: z.string().refine((t) => t in DOC_TYPES),
      size: z.number().int().min(1).max(DOC_MAX_BYTES),
    }).parse({ token: d.get("token"), name: file.name || "documento", type: file.type, size: file.size });
    return { ...fields, file };
  })
  .handler(async ({ data }) => storeGuestDocument(data.token, data.file, data.name, data.type));
