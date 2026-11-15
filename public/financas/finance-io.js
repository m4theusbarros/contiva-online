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
  root.ContivaIO = { dateOf, amount, parse, keys, csv };
})(globalThis);