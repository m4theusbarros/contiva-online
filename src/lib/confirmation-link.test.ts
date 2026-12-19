import { describe, expect, it } from "vitest";
import { confirmationLinkState } from "./confirmation-link";

describe("confirmationLinkState", () => {
  it("reports an expired or reused link", () => {
    expect(confirmationLinkState("?error=access_denied&error_code=otp_expired", "")).toBe("failed");
    expect(confirmationLinkState("", "#error=access_denied&error_code=otp_expired&error_description=x")).toBe("failed");
  });
  it("reports a confirmed signup only for the signup link", () => {
    expect(confirmationLinkState("", "#access_token=a&refresh_token=b&type=signup")).toBe("confirmed");
    expect(confirmationLinkState("", "#access_token=a&refresh_token=b&type=recovery")).toBeNull();
  });
  it("ignores an ordinary visit", () => {
    expect(confirmationLinkState("?modo=cadastro", "")).toBeNull();
  });
});
