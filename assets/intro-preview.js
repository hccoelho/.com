(() => {
  const intro = document.querySelector('[data-ink-intro]');
  if (!intro) return;
  // Small upright print, in the order a fine pen would make each stroke.
  const ink = {
    I:[4.9,'M.8 1.6 H4.1','M2.5 1.6 L2.45 10.3','M.8 10.3 H4.15'],
    A:[7.8,'M.7 10.4 L3.8 1.4 L7.1 10.4','M1.9 7.3 H5.9'],
    a:[6.4,'M5.1 5.6 C4.5 4.9 4 4.7 3.3 4.7 C1.7 4.7 .9 6 .9 7.6 C.9 9.3 1.8 10.35 3.2 10.35 Q4.4 10.35 5.15 9.3','M5.15 4.8 L5.2 10.35'],
    b:[6.3,'M1.2 1.45 V10.35','M1.2 6 Q2 4.75 3.4 4.75 C4.9 4.75 5.55 6 5.55 7.55 C5.55 9.15 4.75 10.35 3.3 10.35 Q2 10.35 1.2 9.35'],
    c:[5.7,'M4.95 5.45 Q4.35 4.68 3.3 4.68 C1.75 4.68 .9 5.9 .9 7.6 C.9 9.3 1.85 10.35 3.3 10.35 Q4.4 10.35 5 9.65'],
    d:[6.5,'M5.2 5.65 Q4.4 4.7 3.2 4.7 C1.8 4.7 .9 5.95 .9 7.6 C.9 9.2 1.75 10.35 3.2 10.35 Q4.45 10.35 5.2 9.25','M5.2 1.4 L5.15 10.35'],
    e:[6.1,'M.9 7.4 H5.25 C5.3 5.75 4.45 4.68 3.2 4.68 C1.8 4.68 .9 5.9 .9 7.6 C.9 9.4 1.9 10.35 3.35 10.35 Q4.5 10.35 5.2 9.65'],
    f:[4.6,'M4.15 1.6 Q1.95 .85 1.9 3.5 L1.85 10.35','M.6 4.85 H4'],
    g:[6.35,'M5.05 5.65 Q4.25 4.72 3.15 4.72 C1.65 4.72 .9 6.1 .9 7.6 C.9 9.25 1.8 10.3 3.2 10.3 Q4.4 10.3 5.1 9.25','M5.1 4.8 V10.75 Q5.13 13.4 3.1 13.45 Q1.85 13.5 1.2 12.75'],
    h:[6.35,'M1.2 1.5 V10.35','M1.2 6.05 Q2.15 4.7 3.45 4.7 Q5.1 4.7 5.1 6.55 L5.13 10.35'],
    i:[2.85,'M1.45 2.65 L1.47 2.72','M1.45 4.85 V10.35'],
    k:[5.8,'M1.2 1.5 V10.4','M4.95 4.78 L1.25 8','M2.85 6.65 L5.15 10.4'],
    l:[2.95,'M1.4 1.45 L1.44 10.35'],
    m:[9,'M1.15 4.8 V10.35','M1.15 5.9 Q2.1 4.7 3.18 4.7 Q4.5 4.7 4.5 6.42 V10.35','M4.52 5.95 Q5.43 4.7 6.52 4.7 Q7.84 4.7 7.84 6.42 V10.35'],
    n:[6.35,'M1.15 4.8 V10.35','M1.15 6 Q2.2 4.7 3.45 4.7 Q5.1 4.7 5.1 6.55 V10.35'],
    o:[6.5,'M3.25 4.68 C1.8 4.68 .9 5.9 .9 7.55 C.9 9.2 1.8 10.37 3.25 10.37 C4.75 10.37 5.57 9.16 5.57 7.55 C5.57 5.9 4.75 4.68 3.25 4.68'],
    r:[4.7,'M1.15 4.8 L1.16 10.35','M1.18 6.2 Q2.5 4.3 4.05 4.8'],
    s:[5.57,'M4.7 5.32 Q4.05 4.67 2.97 4.67 Q1.35 4.67 1.25 5.95 C1.15 7.8 4.75 7 4.68 8.92 Q4.64 10.35 2.88 10.35 Q1.65 10.35 .95 9.57'],
    t:[4.7,'M2.08 2.94 L2.02 8.7 Q2 10.95 4 10.15','M.7 4.85 H4.05'],
    u:[6.34,'M1.15 4.8 V8.5 Q1.15 10.35 2.8 10.35 Q4.1 10.35 5.08 9.14','M5.08 4.8 L5.13 10.35'],
    w:[8.22,'M.7 4.82 L2.2 10.3 L4.08 5.05 L5.87 10.3 L7.48 4.8'],
    y:[5.95,'M.65 4.8 L2.95 10.12','M5.28 4.8 L2.37 12.15 Q1.9 13.4 .83 13.3'],
    ',':[2.65,'M1.6 10.05 Q1.6 11.15 .92 11.7'],
    '.':[2.55,'M1.23 10.26 L1.29 10.3'],
  };
  const full = intro.textContent.trim();
  const words = full.split(/\s+/);
  if (!words.every(word => Array.from(word).every(letter => ink[letter]))) return;
  const ns = 'http://www.w3.org/2000/svg';
  const spoken = document.createElement('span');
  spoken.className = 'visually-hidden';
  spoken.textContent = full;
  const drawing = document.createElement('span');
  drawing.setAttribute('aria-hidden', 'true');
  const strokes = [];
  let glyph = 0;
  for (const word of words) {
    const svg = document.createElementNS(ns, 'svg');
    svg.classList.add('intro-ink-word');
    svg.setAttribute('focusable', 'false');
    let x = .4;
    Array.from(word).forEach((letter, i) => {
      const [advance, ...paths] = ink[letter];
      const group = document.createElementNS(ns, 'g');
      group.setAttribute('transform', `translate(${x} ${[0, .045, -.055][glyph++ % 3]})`);
      paths.forEach((data, j) => {
        const path = document.createElementNS(ns, 'path');
        path.setAttribute('d', data);
        path.setAttribute('pathLength', '1');
        group.append(path);
        strokes.push({ path, pause: letter === ',' ? 62 : (i === word.length - 1 && j === paths.length - 1 ? 11 : 0) });
      });
      svg.append(group);
      x += advance;
    });
    svg.setAttribute('viewBox', `0 0 ${x + .45} 15`);
    svg.style.inlineSize = `${(x + .45) / 15 * 1.32}em`;
    drawing.append(svg, ' ');
  }
  intro.replaceChildren(spoken, drawing);

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches || document.hidden || !Element.prototype.animate) return;
  const animations = [];
  let delay = 125;
  strokes.forEach(({ path, pause }, i) => {
    const duration = Math.max(12, Math.min(53, path.getTotalLength() * (1.7 + (i % 5) * .12)));
    animations.push(path.animate([{ strokeDasharray: '1 1', strokeDashoffset: '1' }, { strokeDasharray: '1 1', strokeDashoffset: '0' }], {
      duration, delay, fill: 'backwards', easing: 'cubic-bezier(.28,.06,.66,.98)',
    }));
    delay += duration * .85 + pause;
  });
  function stop() {
    for (const animation of animations) animation.cancel();
    document.removeEventListener('visibilitychange', visibility);
    motion.removeEventListener('change', stop);
  }
  function visibility() {
    if (document.hidden) stop();
  }
  document.addEventListener('visibilitychange', visibility);
  motion.addEventListener('change', stop);
  Promise.allSettled(animations.map(animation => animation.finished)).then(stop);
})();
