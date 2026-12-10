/* Latin lettering drawn for this line, with the small lifts and heavier
   downstrokes of a brush pen. Each array is an advance and ordered pen strokes. */
(() => {
  const intro = document.querySelector('[data-ink-intro]');
  if (!intro) return;
  const ink = {
    I:[4,'M2.1 1.1 Q1.8 5.4 1.9 10.4'],
    A:[8,'M.8 10.5 Q2.6 5.3 4.1 1.2','M4.1 1.2 Q5.9 5.8 7.4 10.3','M2.2 7.1 L6 6.8'],
    a:[6,'M4.9 5.3 C2.5 3.9 .6 6.5 .8 8.9 C1 11.4 3.9 10 4.5 7.9','M5 5.4 Q4.2 8.8 5.4 10.3'],
    b:[6.2,'M1.9 .8 Q1.4 6.1 1.3 10.1','M1.5 7.4 C3.4 3.2 5.7 4.7 5.4 7.7 Q5 10.7 1.5 10.1'],
    c:[5.5,'M4.7 5.4 C2.9 3.8 .7 6.1 .8 8.3 Q1 11.5 4.8 9.5'],
    d:[6.4,'M4.8 5.2 C2.2 3.8 .7 6.9 .9 8.7 Q1.4 12.1 4.7 8.3','M5.6 .7 Q4.6 7.1 5 10.3'],
    e:[5.7,'M1.1 7.3 Q5.9 7.1 4.6 5.2 C3.3 3.6 .7 6.4 .9 8.5 Q1.2 11.7 5 9.6'],
    f:[4.9,'M4.5 1.2 Q2.4 -.1 2 4.3 L1.5 10.5','M.5 5.6 L4.1 5.2'],
    g:[6.2,'M4.8 5.3 C2.6 3.7 .9 6.3 1 8.6 Q1.1 11 4.7 8.3','M5 5.1 Q4.5 7.5 4.8 10 Q5.3 15.6 .8 13'],
    h:[6.4,'M2 .8 Q1.4 5.8 1.3 10.4','M1.5 7.3 Q5.3 2.5 5 7.2 Q4.7 10.2 5.7 10.4'],
    i:[3,'M1.9 5.1 Q1.2 9.1 2.2 10.3','M2 2.7 L2.05 2.8'],
    k:[6,'M1.9 .8 Q1.3 6.5 1.4 10.3','M5.1 4.9 Q3 7 1.7 7.6','M2.7 7.1 Q4 9.4 5.6 10.4'],
    l:[3.4,'M2.2 .9 Q1.5 5.7 1.5 8.7 Q1.6 10.2 2.6 10.3'],
    m:[9.5,'M1.4 5.1 L1.1 10.3','M1.4 7 Q5.2 2.8 4.8 7.8 L4.7 10','M4.9 7 Q8.5 2.8 8.4 7.7 Q8.3 10 9 10.3'],
    n:[6.4,'M1.4 5.2 L1.2 10.3','M1.4 7.1 Q5.4 2.5 5.2 7.7 Q5 10 5.8 10.3'],
    o:[6.3,'M3.8 4.7 C1.1 4.9 .5 7.5 1.1 9.2 C2.6 12.4 6.4 9.5 5.3 6.1 Q4.9 4.8 3.8 4.7'],
    r:[4.8,'M1.4 5.2 Q1.1 8.3 1.2 10.3','M1.4 7.6 Q2.9 4.4 4.3 5.1'],
    s:[5.4,'M4.6 5.4 C2.9 3.8 .7 5.7 1.6 6.9 C2.3 7.9 5.3 7.7 4.4 9.4 Q3.6 11.2 .9 9.8'],
    t:[4.5,'M2.5 2.8 Q1.4 6.4 1.7 8.9 Q1.9 11 3.9 9.8','M.5 5.8 L4.1 5.4'],
    u:[6.2,'M1.5 5.2 Q.2 12.7 4.6 8.9','M5.1 4.9 Q4.5 8.7 5.5 10.3'],
    w:[8.7,'M1 5.2 Q1.8 13.4 4.4 6.8','M4.4 6.8 Q5.8 13.5 7.8 5'],
    y:[6.2,'M1.3 5.1 Q1.2 10.7 4.7 8.9','M5.1 4.9 Q4.9 12.9 1.1 13.7'],
    ',':[2.8,'M1.6 9.9 Q1.7 11 .9 11.7'],
    '.':[2.6,'M1.4 10.1 L1.48 10.14'],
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
      const shift = [0, .12, -.14, .08, -.06][glyph % 5];
      const tilt = [-2, 1, 0, -1, 2][glyph++ % 5];
      group.setAttribute('transform', `translate(${x} ${shift}) rotate(${tilt} 0 10)`);
      paths.forEach((data, j) => {
        const path = document.createElementNS(ns, 'path');
        path.setAttribute('d', data);
        path.setAttribute('pathLength', '1');
        path.setAttribute('stroke-width', j === 0 ? '1.03' : '.8');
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
    const duration = Math.max(12, Math.min(65, path.getTotalLength() * (2.5 + (i % 5) * .17)));
    animations.push(path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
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
