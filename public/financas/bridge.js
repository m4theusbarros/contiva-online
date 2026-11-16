/* Contiva bridge: connects the finance app (this frame) to the signed-in Contiva page around it. */
(function () {
  var ORIGIN = location.origin;
  var pend = {}, seq = 0, subs = {}, revisions = {};
  var hash = new URLSearchParams(location.hash.slice(1));
  window.__CUID = hash.get("u") || "";
  try { var theme = localStorage.getItem("contiva-theme"); if (theme === "dark" || theme === "light") document.documentElement.dataset.theme = theme; } catch(e) {}
  function call(op, args) {
    return new Promise(function (res, rej) {
      if (window.parent === window) return rej(new Error("no_parent"));
      var id = ++seq;
      var retry = op === "user.id" ? setInterval(function () {
        window.parent.postMessage({ __ctv: 1, t: "req", id: id, op: op, args: args || {} }, ORIGIN);
      }, 1000) : null;
      var timeout = setTimeout(function () {
        if (retry) clearInterval(retry);
        delete pend[id];
        rej(new Error("Tempo de resposta esgotado. Seus dados locais foram preservados."));
      }, 90000);
      pend[id] = { res: res, rej: rej, timeout: timeout, retry: retry };
      window.parent.postMessage({ __ctv: 1, t: "req", id: id, op: op, args: args || {} }, ORIGIN);
    });
  }
  window.addEventListener("message", function (e) {
    if (e.origin !== ORIGIN || e.source !== window.parent) return;
    var m = e.data;
    if (!m || !m.__ctv) return;
    if (m.t === "theme" && (m.value === "dark" || m.value === "light")) { document.documentElement.dataset.theme = m.value; }
    if (m.t === "res") {
      var p = pend[m.id];
      if (!p) return;
      clearTimeout(p.timeout);
      if (p.retry) clearInterval(p.retry);
      delete pend[m.id];
      if (m.ok) p.res(m.value);
      else { var err = new Error(m.error || "erro"); err.code = m.code; p.rej(err); }
    } else if (m.t === "snap") {
      (subs[m.path] || []).forEach(function (s) {
        var d = m.data;
        s.cb({ exists: !!m.exists, data: function () { return d; }, accept: function () { revisions[m.path] = m.revision; } });
      });
    } else if (m.t === "snaperr") {
      (subs[m.path] || []).forEach(function (s) { if (s.err) s.err(new Error(m.error)); });
    }
  });
  var db = {
    doc: function (path) {
      return {
        set: function (data) { return call("doc.set", { path: path, data: data, revision: revisions[path] }).then(function (result) { revisions[path] = result.revision; return result; }); },
        onSnapshot: function (cb, err) {
          var subscription = { cb: cb, err: err };
          (subs[path] = subs[path] || []).push(subscription);
          call("doc.sub", { path: path }).catch(function (e) { if (err) err(e); });
          return function () { subs[path] = (subs[path] || []).filter(function (s) { return s !== subscription; }); };
        },
      };
    },
  };
  var user = {
    id: function () { return call("user.id"); },
    profiles: function (ids) { return call("user.profiles", { ids: ids }); },
  };
  var sample = { json: function (prompt) { return call("ai.json", { prompt: prompt }); } };
  window.claude = {
    use: function (name) {
      if (window.parent === window) return Promise.resolve(null);
      return Promise.resolve(name === "db" ? db : name === "user" ? user : name === "sample" ? sample : null);
    },
  };
  window.ctv = {
    call: call,
    nav: function (to) { window.parent.postMessage({ __ctv: 1, t: "nav", to: to }, ORIGIN); },
  };
})();
