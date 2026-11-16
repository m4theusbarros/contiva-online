export function recipeCost(lines: { quantity: number; average_cost: number }[], yieldQuantity: number) {
  if (!(yieldQuantity > 0)) throw new Error("Rendimento inválido");
  return Math.round(lines.reduce((total, line) => total + line.quantity * line.average_cost, 0) / yieldQuantity * 100) / 100;
}
export function cmvSummary(rows: { covered: boolean; cost: number; revenue: number }[]) {
  const covered = rows.filter(row => row.covered);
  const cost = Math.round(covered.reduce((sum, row) => sum + row.cost, 0) * 100) / 100;
  const revenue = Math.round(covered.reduce((sum, row) => sum + row.revenue, 0) * 100) / 100;
  return { cost, revenue, percent: revenue ? cost / revenue * 100 : 0, missing: rows.length - covered.length };
}
export function stockAttention<T extends { active: boolean; stock: number; minimum: number }>(rows: T[]) {
  return rows.filter(row => row.active && Number(row.stock) <= Number(row.minimum)).sort((a,b)=>Number(a.stock)-Number(b.stock));
}