// Browser-only PDF builder for the management reports. Import it dynamically from an event handler.
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export type Tone = "good" | "bad" | "neutral";
export type ReportSection =
  | { kind: "cards"; title: string; note?: string; items: { label: string; value: string; note?: string; tone?: Tone }[] }
  | { kind: "table"; title: string; note?: string; head: string[]; rows: string[][]; numeric?: number[]; empty?: string }
  | { kind: "bars"; title: string; note?: string; data: { label: string; value: number | null; light?: boolean }[]; format: (n: number) => string; empty?: string }
  | { kind: "progress"; title: string; note?: string; items: { name: string; detail: string; percent: number; status: string; tone: Tone; left: string; right: string }[]; empty?: string }
  | { kind: "text"; title: string; lines: string[] };
export type ReportInput = { company: string; service: string; title: string; period: string; generatedAt: Date; sections: ReportSection[]; logo?: string | null };

const DEEP: [number, number, number] = [13, 52, 41], PRIMARY: [number, number, number] = [22, 92, 72], LEAF: [number, number, number] = [60, 190, 115];
const INK: [number, number, number] = [28, 36, 33], MUTED: [number, number, number] = [104, 116, 111], LINE: [number, number, number] = [221, 228, 224], SOFT: [number, number, number] = [244, 247, 245], BAD: [number, number, number] = [190, 50, 45];
const M = 14, W = 210, H = 297, TOP = 22, BOTTOM = H - 18;
/** The built-in PDF fonts only cover Latin-1: normalise the few symbols the app uses elsewhere. */
export const pdfText = (s: string) => s.replace(/[\u00a0\u202f\u2009]/g, " ").replace(/[\u2212\u2013\u2014]/g, "-").replace(/\u2192/g, ">").replace(/[\u201c\u201d]/g, '"').replace(/\u2026/g, "...").replace(/[^\x00-\xff]/g, "");
const toneColor = (t?: Tone) => t === "good" ? PRIMARY : t === "bad" ? BAD : INK;

export function buildReportPdf(input: ReportInput): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const t = (s: string) => pdfText(s);
  let y = 0;
  const room = (need: number) => { if (y + need > BOTTOM) { doc.addPage(); y = TOP; } };
  const heading = (title: string, note?: string, keep = 30) => {
    room(keep);
    doc.setFillColor(...LEAF); doc.rect(M, y, 1.2, 5.5, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(12.5); doc.setTextColor(...DEEP); doc.text(t(title), M + 4, y + 4.4);
    y += 8.5;
    if (note) { doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(...MUTED); const lines = doc.splitTextToSize(t(note), W - 2 * M) as string[]; doc.text(lines, M, y + 2.5); y += lines.length * 3.8 + 2; }
  };
  const emptyLine = (text: string) => { doc.setFont("helvetica", "italic"); doc.setFontSize(9); doc.setTextColor(...MUTED); doc.text(t(text), M, y + 3); y += 8; };

  // Cover band
  doc.setFillColor(...DEEP); doc.rect(0, 0, W, 46, "F");
  doc.setFillColor(...LEAF); doc.rect(0, 46, W, 1.4, "F");
  let x = M;
  if (input.logo?.startsWith("data:image/png")) { try { doc.setFillColor(255, 255, 255); doc.roundedRect(M, 11, 22, 22, 3, 3, "F"); doc.addImage(input.logo, "PNG", M + 2, 13, 18, 18, undefined, "FAST"); x = M + 27; } catch { x = M; } }
  doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(18);
  doc.text((doc.splitTextToSize(t(input.company), W - x - M - 30) as string[]).slice(0, 2), x, 18);
  doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.setTextColor(214, 236, 226); doc.text(t(input.title), x, 32);
  doc.setFontSize(9); doc.text(t(`${input.service} · Período: ${input.period}`), x, 38.5);
  doc.setFont("helvetica", "bold"); doc.setFontSize(12); doc.setTextColor(255, 255, 255); doc.text("contiva.", W - M, 18, { align: "right" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(214, 236, 226);
  doc.text(t(`Gerado em ${input.generatedAt.toLocaleDateString("pt-BR")} às ${input.generatedAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`), W - M, 38.5, { align: "right" });
  y = 56;

  for (const s of input.sections) {
    if (s.kind === "cards") {
      const cols = s.items.length >= 4 ? 4 : Math.max(2, s.items.length), gap = 3, cw = (W - 2 * M - gap * (cols - 1)) / cols, ch = 23;
      heading(s.title, s.note, ch + 14);
      s.items.forEach((item, i) => {
        const col = i % cols; if (col === 0 && i > 0) y += ch + gap; if (col === 0) room(ch + 2);
        const cx = M + col * (cw + gap);
        doc.setFillColor(...SOFT); doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.roundedRect(cx, y, cw, ch, 2, 2, "FD");
        doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); doc.setTextColor(...MUTED); doc.text((doc.splitTextToSize(t(item.label), cw - 6) as string[]).slice(0, 2), cx + 3, y + 5);
        doc.setFont("helvetica", "bold"); doc.setTextColor(...toneColor(item.tone));
        let size = 13; doc.setFontSize(size); const value = t(item.value);
        while (doc.getTextWidth(value) > cw - 6 && size > 7) { size -= 0.5; doc.setFontSize(size); }
        doc.text(value, cx + 3, y + 14.5);
        if (item.note) { doc.setFont("helvetica", "normal"); doc.setFontSize(7); doc.setTextColor(...MUTED); doc.text((doc.splitTextToSize(t(item.note), cw - 6) as string[]).slice(0, 1), cx + 3, y + 19.5); }
      });
      y += ch + 8;
    } else if (s.kind === "table") {
      heading(s.title, s.note, 34);
      if (!s.rows.length) { emptyLine(s.empty ?? "Sem registros no período."); continue; }
      const numeric = new Set(s.numeric ?? s.head.map((_, i) => i).slice(1));
      autoTable(doc, {
        startY: y, margin: { left: M, right: M, top: TOP, bottom: 20 }, head: [s.head.map(t)], body: s.rows.map(r => r.map(t)), theme: "plain", rowPageBreak: "avoid",
        styles: { font: "helvetica", fontSize: 8.8, cellPadding: { top: 2.2, bottom: 2.2, left: 2.5, right: 2.5 }, textColor: INK, lineColor: LINE, lineWidth: { bottom: 0.2 }, overflow: "linebreak", valign: "middle" },
        headStyles: { fillColor: SOFT, textColor: MUTED, fontStyle: "bold", fontSize: 8, lineWidth: { bottom: 0.3 }, lineColor: LINE },
        columnStyles: Object.fromEntries(s.head.map((_, i) => [i, numeric.has(i) ? { halign: "right" as const, cellWidth: "auto" as const } : { halign: "left" as const }])),
        didParseCell: d => { if (d.section === "head" && numeric.has(d.column.index)) d.cell.styles.halign = "right"; if (d.section === "body" && numeric.has(d.column.index)) d.cell.styles.overflow = "visible"; if (d.section === "body" && d.column.index === 0) d.cell.styles.fontStyle = "bold"; },
      });
      y = ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY) + 9;
    } else if (s.kind === "bars") {
      const ch = 52;
      heading(s.title, s.note, ch + 20);
      const known = s.data.filter(d => d.value !== null);
      if (!known.length) { emptyLine(s.empty ?? "Sem histórico registrado."); continue; }
      const max = Math.max(1, ...known.map(d => d.value ?? 0)), left = M + 20, right = W - M, base = y + ch, n = s.data.length, slot = (right - left) / n, bw = Math.min(14, slot * 0.62);
      doc.setFontSize(7); doc.setFont("helvetica", "normal");
      for (let g = 0; g <= 4; g++) { const gy = base - (ch - 6) * g / 4; doc.setDrawColor(...LINE); doc.setLineWidth(0.15); doc.line(left, gy, right, gy); doc.setTextColor(...MUTED); doc.text(t(s.format(max * g / 4)), left - 2, gy + 1, { align: "right" }); }
      s.data.forEach((d, i) => {
        const cx = left + slot * i + slot / 2;
        if (d.value !== null) {
          const h = Math.max(0.3, (ch - 6) * Math.max(0, d.value) / max);
          if (d.light) doc.setFillColor(160, 214, 186); else doc.setFillColor(...PRIMARY);
          doc.roundedRect(cx - bw / 2, base - h, bw, h, 0.8, 0.8, "F");
          if (n <= 13) { doc.setFontSize(6.3); doc.setTextColor(...INK); doc.text(t(s.format(d.value)), cx, base - h - 1.2, { align: "center" }); }
        } else if (n <= 13) { doc.setFontSize(6.3); doc.setTextColor(...MUTED); doc.text("s/ hist.", cx, base - 1.5, { align: "center" }); }
        if (n <= 13 || i % 2 === 0) { doc.setFontSize(7); doc.setTextColor(...MUTED); doc.text(t(d.label), cx, base + 4, { align: "center" }); }
      });
      y = base + 11;
    } else if (s.kind === "progress") {
      heading(s.title, s.note, 30);
      if (!s.items.length) { emptyLine(s.empty ?? "Nenhuma meta no período."); continue; }
      for (const g of s.items) {
        room(22);
        doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.setTextColor(...INK); doc.text((doc.splitTextToSize(t(g.name), W - 2 * M - 42) as string[]).slice(0, 1), M, y + 4);
        const badge = t(g.status), bwid = doc.getTextWidth(badge) * 0.8 + 6;
        doc.setFillColor(...(g.tone === "good" ? ([222, 242, 231] as [number, number, number]) : g.tone === "bad" ? ([250, 226, 224] as [number, number, number]) : SOFT)); doc.roundedRect(W - M - bwid, y, bwid, 5.6, 2.8, 2.8, "F");
        doc.setFontSize(8); doc.setTextColor(...toneColor(g.tone)); doc.text(badge, W - M - bwid / 2, y + 3.9, { align: "center" });
        doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...MUTED); doc.text(t(g.detail), M, y + 8.6);
        doc.setFillColor(...LINE); doc.roundedRect(M, y + 11, W - 2 * M, 2.6, 1.3, 1.3, "F");
        const pw = (W - 2 * M) * Math.max(0, Math.min(100, g.percent)) / 100;
        if (pw > 0.5) { doc.setFillColor(...(g.tone === "bad" ? BAD : PRIMARY)); doc.roundedRect(M, y + 11, pw, 2.6, 1.3, 1.3, "F"); }
        doc.setFontSize(8.5); doc.setTextColor(...INK); doc.text(t(g.left), M, y + 17.6); doc.text(t(g.right), W - M, y + 17.6, { align: "right" });
        y += 23;
      }
      y += 3;
    } else {
      heading(s.title, undefined, 20);
      doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.setTextColor(...INK);
      for (const line of s.lines) { const wrapped = doc.splitTextToSize(t(line), W - 2 * M - 4) as string[]; room(wrapped.length * 4.4 + 2); doc.setFillColor(...LEAF); doc.circle(M + 1, y + 2, 0.7, "F"); doc.text(wrapped, M + 4, y + 3); y += wrapped.length * 4.4 + 1.6; }
      y += 6;
    }
  }

  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    if (p > 1) { doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.setTextColor(...DEEP); doc.text((doc.splitTextToSize(t(input.company), 90) as string[]).slice(0, 1), M, 12); doc.setFont("helvetica", "normal"); doc.setTextColor(...MUTED); doc.text(t(`${input.title} · ${input.period}`), W - M, 12, { align: "right" }); doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.line(M, 15, W - M, 15); }
    doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.line(M, H - 13, W - M, H - 13);
    doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.setTextColor(...PRIMARY); doc.text("contiva.", M, H - 8);
    doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); doc.setTextColor(...MUTED);
    doc.text(t(`Relatório gerado pelo sistema com os dados registrados até ${input.generatedAt.toLocaleDateString("pt-BR")}`), W / 2, H - 8, { align: "center" });
    doc.text(`Página ${p} de ${pages}`, W - M, H - 8, { align: "right" });
  }
  return doc;
}
