/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Front page and small page widgets: highlight tiles as proof cards, the Motion switch and the prompt anatomy hover.
(function () {
  const S = /** @type {any} */ (window).Site;
  document.querySelectorAll('div.hl > a[href^="#ex-"]').forEach(a => {
    const card = document.getElementById(a.getAttribute('href').slice(1)), c = card && EX.cards.find(x => 'ex-' + x.id === card.id), label = a.querySelector('span'), img = a.querySelector('img');
    if (!c || !label || !img) { console.error('highlight without a card: ' + a.getAttribute('href')); return; }
    const stage = document.createElement('span'); stage.className = 'hl-stage'; img.replaceWith(stage); stage.appendChild(img); img.alt = '';
    label.className = 'tags'; label.innerHTML = `<span class="tag ${S.RUNS[c.runs] || 'cpu'}">${c.runs}</span><span class="tool">${label.textContent}</span><span class="no">No. ${card.dataset.no}</span>`;
    const go = document.createElement('span'); go.className = 'open'; go.textContent = 'Open the card'; a.appendChild(go);
  });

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
