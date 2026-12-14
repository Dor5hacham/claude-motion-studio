/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// The technique index: table groups for the learning demos, the Motion workbench and the Make tools, then one per catalog section. Built the first time the index is about to show.
(function () {
  const S = /** @type {any} */ (window).Site;
  const LEARN = [['Easing', 'easing', 'Canvas 2D', 'CPU'], ['Easing race', 'easing', 'Canvas 2D', 'CPU'], ['Stagger', 'stagger', 'Canvas 2D', 'CPU'], ['Squash and stretch', 'vocabulary', 'Canvas 2D', 'CPU'], ['Anticipation and overshoot', 'vocabulary', 'Canvas 2D', 'CPU'],
    ['Timing', 'compare', 'Canvas 2D', 'CPU'], ['Hold', 'compare', 'Canvas 2D', 'CPU'], ['Follow-through and overlap', 'compare', 'Canvas 2D', 'CPU'], ['Secondary motion', 'compare', 'Canvas 2D', 'CPU'], ['Arcs', 'compare', 'Canvas 2D', 'CPU'], ['Rhythm and beat sync', 'compare', 'Canvas 2D + Web Audio', 'CPU'], ['Seamless loop', 'compare', 'Canvas 2D', 'CPU'], ['Parallax (comparison)', 'compare', 'Canvas 2D', 'CPU'],
    ['Frames and frame rate', 'pipeline', 'Canvas 2D', 'CPU'], ['Camera moves (11)', 'camera', 'Canvas 2D 3D projection', 'CPU'], ['Transitions (11)', 'transitions', 'Canvas 2D compositing', 'CPU'], ['Post effects stack', 'post', 'WebGL2 fragment shader', 'GPU'], ['Mood recipes (6)', 'prompting', 'Canvas 2D', 'CPU'], ['Your words, live', 'words', 'Canvas 2D', 'CPU'], ['Logo reveal, played live', 'examples', 'Canvas 2D', 'CPU']];
  const WORKBENCH = [['Easing curve editor', 'wb-curve'], ['Spring designer', 'wb-spring'], ['Stagger choreographer', 'wb-stagger'], ['Motion path maker', 'wb-path'], ['Beat and cut planner', 'wb-beat'], ['Shutter and motion blur lab', 'wb-shutter'], ['Recipe mixer', 'wb-mixer']];
  const MAKE = [['Director', 'director', 'Canvas 2D + Web Audio + MediaRecorder', 'live tool, records a reel'], ['Brand motion kit', 'brandkit', 'Canvas 2D + MediaRecorder', 'live tool, writes motion tokens']];
  const table = /** @type {HTMLTableElement} */ (document.getElementById('tech-index'));
  const group = name => {
    const body = document.createElement('tbody'); body.className = 'closed';
    body.innerHTML = `<tr class="grp"><th colspan="4">${name}<span></span><button type="button" class="grp-toggle" aria-expanded="false" aria-label="Show ${name}">Show</button></th></tr>`;
    const b = /** @type {HTMLButtonElement} */ (body.querySelector('.grp-toggle'));
    b.addEventListener('click', () => { const open = body.classList.toggle('closed') === false; b.setAttribute('aria-expanded', String(open)); b.textContent = open ? 'Hide' : 'Show'; b.setAttribute('aria-label', (open ? 'Hide ' : 'Show ') + name); });
    table.appendChild(body); return body;
  };
  const row = (body, r) => {
    const tr = document.createElement('tr'); tr.dataset.runs = r.runs;
    tr.innerHTML = `<td><a href="#${r.href}">${r.name}</a></td><td>${r.tool}</td><td><span class="tag ${S.RUNS[r.runs] || 'cpu'}">${r.runs}</span></td><td class="dim">${r.type}${r.proof ? `<button type="button" class="proofopen" data-proof="${r.href}">Galley proof</button>` : ''}</td>`;
    body.appendChild(tr); return tr;
  };
  const learnRow = (body, r) => { const tr = row(body, r); tr.dataset.sec = r.sec; tr.dataset.search = (r.name + ' ' + r.words + ' ' + r.tool).toLowerCase(); return tr; };
  S.learnRows = []; S.cardRows = []; S.indexGroups = [];
  function build() {
    const gLearn = group('Learn'), gBench = group('Motion workbench'), gMake = group('Make');
    S.learnRows = LEARN.map(([name, href, tool, runs]) => learnRow(gLearn, { sec: 'Learn', name, href, tool, runs, type: 'live lesson', words: 'learn' }))
      .concat(WORKBENCH.map(([name, href]) => learnRow(gBench, { sec: 'Motion workbench', name, href, tool: 'Canvas 2D + JS', runs: 'CPU', type: 'live instrument, writes code', words: 'workbench code ' + href })))
      .concat(MAKE.map(([name, href, tool, type]) => learnRow(gMake, { sec: 'Make', name, href, tool, runs: 'CPU', type, words: 'make' })));
    const byId = new Map(EX.cards.map(c => ['ex-' + c.id, c]));
    document.querySelectorAll('section.cat').forEach(sec => {
      const arts = /** @type {HTMLElement[]} */ ([...sec.querySelectorAll('article.ex')]); if (!arts.length) return;
      const cat = sec.querySelector('.gal').id.slice(4), body = group(S.SECTION[cat] || cat);
      arts.forEach(a => { const c = byId.get(a.id); if (c) S.cardRows.push([row(body, { name: c.title, href: a.id, tool: c.tool, runs: c.runs, type: c.kind === 'video' ? 'rendered clip' : (c.params ? 'live, with sliders' : 'live'), proof: true }), a]); });
    });
    S.indexGroups = /** @type {HTMLTableSectionElement[]} */ ([...table.tBodies]);
    const ih = document.querySelector('#index h2'); if (ih) { const s = document.createElement('span'); s.className = 'count'; s.textContent = (S.learnRows.length + S.cardRows.length) + ' entries'; ih.appendChild(s); }
    if (S.view) S.view();
  }
  whenShown(table, build);
})();
