export const COMPANY_SERVICES = { hospitality: "Hospedagem", restaurant: "Restaurante", barbershop: "Barbearia" } as const;
export type CompanyService = keyof typeof COMPANY_SERVICES;
export function isCompanyService(kind: string): kind is CompanyService {
  return kind === "hospitality" || kind === "restaurant" || kind === "barbershop";
}