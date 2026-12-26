import { describe, expect, it } from "vitest";
import { serviceDestination, serviceFromRedirect } from "./services";
describe("login por serviço", () => {
  it("Finanças abre somente seu painel", () => expect(serviceDestination("finance")).toBe("/app"));
  it("Restaurante abre suas empresas", () => expect(serviceDestination("restaurant")).toBe("/empresas?tipo=restaurant"));
  it("Hospedagem abre suas empresas", () => expect(serviceDestination("hospitality")).toBe("/empresas?tipo=hospitality"));
  it("Barbearia abre suas empresas",()=>expect(serviceDestination("barbershop")).toBe("/empresas?tipo=barbershop"));
  it("identifica Barbearia",()=>expect(serviceFromRedirect("/barbearia/abc")).toBe("barbershop"));
  it("preserva o serviço da empresa no login", () => {
    expect(serviceFromRedirect("/empresas?tipo=restaurant")).toBe("restaurant");
    expect(serviceFromRedirect("/empresas?tipo=hospitality")).toBe("hospitality");
    expect(serviceFromRedirect("/app")).toBe("finance");
    expect(serviceFromRedirect("/conta")).toBeUndefined();
  });
});