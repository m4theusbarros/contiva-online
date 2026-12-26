import { describe, expect, it } from "vitest";
import { isCompanyService } from "./company-services";
describe("company services", () => {
  it("accepts restaurant as a service", () => expect(isCompanyService("restaurant")).toBe(true));
  it("accepts hospitality as a service", () => expect(isCompanyService("hospitality")).toBe(true));
  it("accepts barbershop",()=>expect(isCompanyService("barbershop")).toBe(true));
  it("does not offer a separate business service", () => expect(isCompanyService("business")).toBe(false));
});