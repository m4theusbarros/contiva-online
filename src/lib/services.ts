export type Service = "finance" | "restaurant" | "hospitality" | "barbershop";
export const SERVICE_NAMES: Record<Service, string> = { finance: "Finanças", restaurant: "Restaurante", hospitality: "Hospedagem", barbershop: "Barbearia" };
export function serviceFromRedirect(redirect?: string): Service | undefined {
  if (redirect?.startsWith("/app")) return "finance";
  if (redirect?.includes("tipo=restaurant") || redirect?.startsWith("/restaurante/")) return "restaurant";
  if (redirect?.includes("tipo=hospitality") || redirect?.startsWith("/hospedagem/")) return "hospitality" | "barbershop";
  if (redirect?.includes("tipo=barbershop") || redirect?.startsWith("/barbearia/")) return "barbershop";
  return undefined;
}
export function serviceDestination(service: Service): string {
  return service === "finance" ? "/app" : `/empresas?tipo=${service}`;
}