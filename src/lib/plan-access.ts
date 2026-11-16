export function hasFinanceSubscription(access: string | undefined, permanent: boolean): boolean {
  return permanent || access === "paid";
}

export function financePlanIncludes(owned: "individual" | "casal", requested: "individual" | "casal"): boolean {
  return owned === "casal" || owned === requested;
}