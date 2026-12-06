import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { fetchGuestLinkInfo } from "./guest-link.server";

/** Public by design: the single-use token is the credential, and only the company name and stay dates are returned. */
export const getGuestLinkInfo = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token: z.string().regex(/^[a-f0-9]{64}$/) }).parse(d))
  .handler(async ({ data }) => fetchGuestLinkInfo(data.token));
