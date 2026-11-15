export function downloadText(text: string, name: string, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a"); a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export function csv(rows: unknown[][]) {
  return "\uFEFF" + rows.map(row => row.map(value => {
    const text = String(value ?? "");
    return '"' + (/^[=+@\-\t\r]/.test(text) ? "'" : "") + text.replaceAll('"', '""') + '"';
  }).join(";")).join("\r\n");
}
export function splitBill(total: number, people: number) {
  if (!Number.isFinite(total) || total < 0 || !Number.isInteger(people) || people < 1 || people > 100) throw new Error("Divisão inválida.");
  const cents = Math.round(total * 100);
  return Array.from({ length: people }, (_, i) => (Math.floor(cents / people) + (i < cents % people ? 1 : 0)) / 100);
}
export function printRows(title: string, headings: string[], rows: unknown[][]) {
  const w = window.open("", "_blank");
  if (!w) throw new Error("Permita abrir a janela de impressão.");
  const escape = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
  w.document.write(`<!doctype html><html lang="pt-BR"><head><title>${escape(title)}</title><style>@page{size:A4;margin:12mm}body{font-family:Arial,sans-serif}table{width:100%;border-collapse:collapse}td,th{text-align:left;border-bottom:1px solid;padding:10px}tr{break-inside:avoid}</style></head><body><h1>${escape(title)}</h1><table><thead><tr>${headings.map(h => `<th>${escape(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(v => `<td>${escape(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></body></html>`);
  w.document.close(); w.focus(); w.print();
}