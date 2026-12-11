(() => {
  const eggs = {
    name_reveal: ['hover', 'click', 'keyboard'],
    work_timeline: ['hover', 'click', 'keyboard'],
    header_boy: ['hover', 'click', 'double_click'],
    rope_drop: ['idle'],
  };
  function track(name, data) {
    if (typeof window.va !== 'function') return false;
    try {
      window.va('event', data ? { name, data } : { name });
      return true;
    } catch {
      return false; // Analytics must never affect the interaction itself.
    }
  }
  const sent = new Set();
  window.trackEasterEgg = (egg, trigger) => {
    if (!Object.hasOwn(eggs, egg) || !eggs[egg].includes(trigger)) return;
    const key = `${egg}/${trigger}`;
    // Count discoveries once per page load, not every pass over the same spot.
    if (!sent.has(key) && track('easter_egg', { egg, trigger })) sent.add(key);
  };

  window.trackContact = (action) => {
    if (action === 'open') track('contact_open');
    if (action === 'sent') track('contact_sent');
  };

  const companies = new Set(['grow_therapy', 'included_health', 'uber', 'microsoft']);
  const networks = new Set(['x', 'github', 'linkedin', 'claude']);
  for (const row of document.querySelectorAll('details[data-track-company]')) {
    const company = row.dataset.trackCompany;
    if (!companies.has(company)) continue;
    row.addEventListener('toggle', () => {
      if (row.open) track('work_expand', { company });
    });
  }
  function trackLink(event) {
    if (event.type === 'auxclick' && event.button !== 1) return;
    const link = event.target.closest?.('a[data-track-article], a[data-track-social]');
    if (!link) return;
    const { trackArticle: article, trackPlacement: placement, trackSocial: network } = link.dataset;
    if (article === 'pair_prompting' && (placement === 'home' || placement === 'writing')) {
      track('article_click', { article, placement });
    } else if (networks.has(network)) {
      track('social_click', { network });
    }
  }
  document.addEventListener('click', trackLink, { capture: true });
  document.addEventListener('auxclick', trackLink, { capture: true });
})();
