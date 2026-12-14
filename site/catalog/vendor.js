/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// On-demand loader for the third-party libraries in site/vendor/: EX.need(files) loads each file once as a classic script, and EX.lib(files, setup) wraps a card setup so it runs after its files load. Under a virtual clock (the capture scripts replace performance.now) every card's files load at once, so no recorded frame waits for a download.
(function () {
  const BASE = new URL('../vendor/', /** @type {HTMLScriptElement} */ (document.currentScript).src).href;
  const loads = Object.create(null), ready = Object.create(null);
  const eager = performance.now !== Performance.prototype.now;
  function load(file) {
    if (!loads[file]) loads[file] = new Promise(res => {
      const sc = document.createElement('script'); sc.src = BASE + file; sc.async = false;
      sc.onload = () => { ready[file] = true; res(true); };
      sc.onerror = () => { delete loads[file]; console.error('vendor file did not load: ' + sc.src); res(false); };
      document.head.appendChild(sc);
    });
    return loads[file];
  }
  EX.need = function (files) {
    if (!Array.isArray(files)) throw new TypeError('EX.need: files must be an array');
    return Promise.all(files.map(load));
  };
  EX.lib = function (files, setup) {
    if (!Array.isArray(files) || typeof setup !== 'function') throw new TypeError('EX.lib: needs a file array and a setup function');
    if (eager) files.forEach(load);
    return function (stage, L) {
      if (files.every(f => ready[f])) return setup(stage, L);
      const tok = L.libTok = {};
      EX.need(files).then(() => {
        if (L.libTok !== tok) return;
        try { L.frame = setup(stage, L); } catch (err) { L.frame = null; console.error(L.d.id, err); }
        L.t = 0; L.still = L.paused;
      });
      return () => {};
    };
  };
})();
