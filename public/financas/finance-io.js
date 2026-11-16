/* Papa Parse is vendored from the installed dependency; no external service. */
(function (root) {
  function dateOf(value) {
    const s = String(value).trim();
    let m = /^(\d{4})-?(\d{2})-?(\d{2})/.exec(s);
    if (!m) { const b = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s); if (b) m = [b[0], b[3], b[2], b[1]]; }
    if (!m) return null;
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null;
  }
  function amount(value) {
    let s = String(value).trim().replace(/^R\$\s*/, '');
    if (/^-?[\d.]+,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    if (!/^-?\d+(\.\d{1,2})?$/.test(s)) return NaN;
    return Number(s);
  }
  function parse(txt) {
    const rows = []; let rejected = 0;
    function add(d, n, v, sourceId) {
      if (!d || !Number.isFinite(v) || v === 0) { rejected++; return; }
      rows.push({ d, n: String(n || '').slice(0, 240), v, sourceId: sourceId || '' });
    }
    if (/<OFX|OFXHEADER/i.test(txt)) {
      txt.split(/<STMTTRN>/i).slice(1).forEach(b => {
        const g = t => { const m = new RegExp('<' + t + '>([^<\\r\\n]*)', 'i').exec(b); return m ? m[1].trim() : ''; };
        add(dateOf(g('DTPOSTED')), g('MEMO') || g('NAME'), amount(g('TRNAMT')), g('FITID'));
      });
    } else {
      const result = root.Papa.parse(txt.replace(/^\uFEFF/, ''), { skipEmptyLines: 'greedy' });
      if (result.errors.some(e => e.code === 'MissingQuotes' || e.code === 'InvalidQuotes')) throw new Error('CSV com aspas inválidas.');
      result.data.forEach((r, i) => {
        if (i === 0 && r.some(x => /^(data|date|descrição|descricao|description)$/i.test(x.trim()))) return;
        let d = null, v = NaN, n = '';
        r.forEach(x => { if (!d && dateOf(x)) d = dateOf(x); else if (!Number.isFinite(v) && Number.isFinite(amount(x))) v = amount(x); else if (/[A-Za-zÀ-ú]/.test(x)) n = x; });
        add(d, n, v, '');
      });
    }
    return { rows, rejected };
  }
  function keys(rows, target) {
    const counts = {};
    return rows.map(x => {
      const day = [x.d.getFullYear(), x.d.getMonth() + 1, x.d.getDate()].join('-');
      const base = JSON.stringify([target, day, x.n.trim().toLowerCase(), Math.round(x.s * 100)]);
      counts[base] = (counts[base] || 0) + 1;
      return x.sourceId ? JSON.stringify([target, 'ofx', x.sourceId]) : base + ':' + counts[base];
    });
  }
  function csv(rows) {
    const cell = v => { let s = String(v == null ? '' : v); if (/^[\s]*[=+@-]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    return '\uFEFF' + rows.map(r => r.map(cell).join(';')).join('\r\n');
  }
  function category(name, history) {
    const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
    const n = norm(name);
    const previous = (history || []).find(x => norm(x.nome) === n && x.cat && x.cat !== 'Outros');
    if (previous) return previous.cat;
    const rules = [
      [/\b(posto|gasolina|etanol|diesel|combustivel|ipiranga|shell|petrobras|ale combustiveis)\b/, 'Combustível'],
      [/\b(mercado|supermercado|supermercados|atacado|atacadao|assai|carrefour|padaria|acougue|hortifruti)\b/, 'Mercado'],
      [/\b(uber|99|taxi|onibus|metro|estacionamento|pedagio|passagem)\b/, 'Transporte'],
      [/\b(farmacia|drogaria|drogasil|droga raia|hospital|clinica|laboratorio|consulta|dentista|saude)\b/, 'Saúde'],
      [/\b(ifood|restaurante|lanchonete|pizzaria|cinema|netflix|spotify|bar|hotel|viagem)\b/, 'Lazer'],
      [/\b(aluguel|condominio|energia|luz|agua|internet|vivo|claro|tim|enel|cemig|sabesp)\b/, 'Moradia'],
      [/\b(material de construcao|leroy merlin|cimento|tinta|pedreiro|obra)\b/, 'Obra']
    ];
    return (rules.find(r => r[0].test(n)) || [null, 'Outros'])[1];
  }
  function parsePDFLines(lines) {
    const rows = []; let rejected = 0;
    lines.forEach(line => {
      const m = /^\s*(\d{2}\/\d{2}\/\d{4})\s+(.+?)\s+([+-]?\s*(?:\d{1,3}(?:\.\d{3})*|\d+),\d{2})(?:\s*([CD]))?(?:\s+.*)?$/i.exec(line);
      if (!m) { if (/^\s*\d{2}\/\d{2}/.test(line)) rejected++; return; }
      if (/\b(saldo|saldo anterior|saldo final|saldo disponivel)\b/i.test(m[2])) return;
      const d = dateOf(m[1]); const signed = m[3].replace(/\s/g, '');
      if (!d || (!/^[+-]/.test(signed) && !m[4])) { rejected++; return; }
      let v = amount(signed.replace(/^\+/, ''));
      if (m[4]) v = Math.abs(v) * (m[4].toUpperCase() === 'D' ? -1 : 1);
      if (!Number.isFinite(v) || v === 0) { rejected++; return; }
      rows.push({ d, n: m[2].trim().slice(0,240), v, sourceId: '' });
    });
    return { rows, rejected };
  }
  async function readPDF(file) {
    const pdfjs = await import('/financas/pdf.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = '/financas/pdf.worker.mjs';
    const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false });
    const doc = await task.promise;
    const lines = [];
    try {
      if (doc.numPages > 100) throw new Error('O PDF deve ter até 100 páginas.');
      for (let p = 1; p <= doc.numPages; p++) {
        const page = await doc.getPage(p), text = await page.getTextContent();
        const groups = new Map();
        for (const item of text.items) {
          if (!('str' in item)) continue;
          const y = Math.round(item.transform[5] / 3) * 3;
          if (!groups.has(y)) groups.set(y, []);
          groups.get(y).push({ x: item.transform[4], text: item.str });
        }
        [...groups.entries()].sort((a,b) => b[0]-a[0]).forEach(([, row]) => lines.push(row.sort((a,b)=>a.x-b.x).map(x=>x.text).join(' ')));
      }
      return parsePDFLines(lines);
    } finally { await task.destroy(); }
  }
  root.ContivaIO = { dateOf, amount, parse, keys, csv, category, parsePDFLines, readPDF };
})(globalThis);