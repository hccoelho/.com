(() => {
  const intro = document.querySelector('[data-word-intro]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!intro || motion.matches || document.hidden || !Element.prototype.animate) return;

  const full = intro.textContent.trim();
  const spoken = document.createElement('span');
  spoken.className = 'visually-hidden';
  spoken.textContent = full;
  const line = document.createElement('span');
  line.setAttribute('aria-hidden', 'true');
  const words = full.split(/\s+/).map((word, i) => {
    const span = document.createElement('span');
    span.className = 'intro-word';
    span.textContent = word;
    if (i) line.append(' ');
    line.append(span);
    return span;
  });
  intro.replaceChildren(spoken, line);

  let delay = 110;
  const animations = words.map(word => {
    const animation = word.animate([{ opacity: 0 }, { opacity: 1 }], {
      delay, duration: 320, easing: 'ease-out', fill: 'backwards',
    });
    delay += /,$/.test(word.textContent) ? 225 : 140;
    return animation;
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
