/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Front page and small page widgets: highlight tiles as proof cards whose videos play only while visible, the Motion switch and the prompt anatomy hover.
(function () {
  const S = /** @type {any} */ (window).Site;
  document.querySelectorAll('div.hl > a[href^="#ex-"]').forEach(a => {
    const card = document.getElementById(a.getAttribute('href').slice(1)), c = card && EX.cards.find(x => 'ex-' + x.id === card.id), label = a.querySelector('span'), vid = a.querySelector('video');
    if (!c || !label || !vid) { console.error('highlight without a card: ' + a.getAttribute('href')); return; }
    const stage = document.createElement('span'); stage.className = 'hl-stage'; vid.replaceWith(stage); stage.appendChild(vid);
    label.className = 'tags'; label.innerHTML = `<span class="tag ${S.RUNS[c.runs] || 'cpu'}">${c.runs}</span><span class="tool">${label.textContent}</span><span class="no">No. ${card.dataset.no}</span>`;
    const go = document.createElement('span'); go.className = 'open'; go.textContent = 'Open the card'; a.appendChild(go);
  });

  const hlVids = /** @type {HTMLVideoElement[]} */ ([...document.querySelectorAll('div.hl video')]), inView = new Set();
  const syncVid = (/** @type {HTMLVideoElement} */ v) => { if (inView.has(v) && !EX.reducedMotion) v.play().catch(() => {}); else v.pause(); };
  const vidIO = new IntersectionObserver(es => es.forEach(e => { const v = /** @type {HTMLVideoElement} */ (e.target); if (e.isIntersecting) inView.add(v); else inView.delete(v); syncVid(v); }), { rootMargin: '200px 0px' });
  hlVids.forEach(v => vidIO.observe(v));
  EX.onMotion(() => hlVids.forEach(syncVid));

  const motionB = document.createElement('button'); motionB.type = 'button'; motionB.className = 'motionpick';
  const showMotion = () => { const on = !EX.reducedMotion; motionB.textContent = 'Motion: ' + (on ? 'on' : 'off'); motionB.setAttribute('aria-pressed', String(on)); };
  motionB.onclick = () => EX.setMotion(EX.reducedMotion);
  EX.onMotion(showMotion); showMotion();
  (S.nav.querySelector('.stylepick') || S.nav.querySelector('.sub') || S.nav.firstElementChild).after(motionB);

  const parts = /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('#anatomy div')), spans = /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('#annot span'));
  parts.forEach(p => {
    p.addEventListener('mouseenter', () => { spans.forEach(s => s.classList.toggle('lit', s.dataset.part === p.dataset.part)); p.classList.add('lit'); });
    p.addEventListener('mouseleave', () => { spans.forEach(s => s.classList.remove('lit')); p.classList.remove('lit'); });
  });
})();
