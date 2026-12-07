// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { prepareCompanyLogo } from "./company-logo";

describe("company logo uploads", () => {
  it("rejects executable SVG content", async () => {
    await expect(prepareCompanyLogo(new File(["<svg/>"], "logo.svg", { type: "image/svg+xml" }))).rejects.toThrow("PNG, JPG ou WebP");
  });
  it("rejects files over 5 MB before decoding", async () => {
    await expect(prepareCompanyLogo(new File([new Uint8Array(5 * 1024 * 1024 + 1)], "logo.png", { type: "image/png" }))).rejects.toThrow("5 MB");
  });
});