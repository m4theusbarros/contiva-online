(function (root) {
  root.ContivaIncome = {
    createMonth(previous, key, monthNumber) {
      return { sal: 0, salP: 0, fat: {}, ok: false, invReal: null, reemb: [], itens: (previous?.itens || []).filter(i => i.rep !== "u" && !(i.rep && monthNumber(i.rep) < monthNumber(key))).map(i => ({ ...i, id: Math.random(), pago: false })) };
    },
    setSalary(months, key, person, value) {
      if (!months[key] || !["sal", "salP"].includes(person) || !Number.isFinite(value) || value < 0) return false;
      months[key][person] = Math.round(value * 100) / 100;
      return true;
    }
  };
})(globalThis);