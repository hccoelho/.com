(() => {
  const eggs = {
    name_reveal: ['hover', 'click', 'keyboard'],
    work_timeline: ['hover', 'click', 'keyboard'],
    header_boy: ['hover', 'click', 'double_click'],
    rope_drop: ['idle'],
  };
  const sent = new Set();
  window.trackEasterEgg = (egg, trigger) => {
    if (!Object.hasOwn(eggs, egg) || !eggs[egg].includes(trigger)) return;
    const key = `${egg}/${trigger}`;
    // Count discoveries once per page load, not every pass over the same spot.
    if (sent.has(key) || typeof window.va !== 'function') return;
    window.va('event', { name: 'easter_egg', data: { egg, trigger } });
    sent.add(key);
  };
})();
