import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../assets/easter-egg-analytics.js', import.meta.url), 'utf8');
function page(rows = []) {
  const calls = [];
  const window = { va: (...args) => calls.push(args) };
  const handlers = new Map();
  const document = {
    querySelectorAll: () => rows,
    addEventListener: (type, handler) => handlers.set(type, handler),
  };
  runInNewContext(source, { window, document });
  return { window, calls, handlers };
}

test('sends only the two supported fields using the Vercel HTML event API', () => {
  const { window, calls } = page();
  window.trackEasterEgg('work_timeline', 'hover', { email: 'unused' });
  assert.equal(JSON.stringify(calls), JSON.stringify([
    ['event', { name: 'easter_egg', data: { egg: 'work_timeline', trigger: 'hover' } }],
  ]));
});

test('deduplicates per egg and trigger, and drops unexpected values', () => {
  const { window, calls } = page();
  for (const [egg, trigger] of [
    ['name_reveal', 'hover'], ['name_reveal', 'hover'], ['name_reveal', 'click'],
    ['work_timeline', 'hover'], ['header_boy', 'double_click'], ['rope_drop', 'idle'],
    ['work_timeline', 'idle'], ['unknown', 'hover'], ['__proto__', 'hover'],
  ]) window.trackEasterEgg(egg, trigger);
  assert.deepEqual(calls.map(([, payload]) => payload.data.trigger), [
    'hover', 'click', 'hover', 'double_click', 'idle',
  ]);
});

test('does not interfere with the page when analytics is missing', () => {
  const { window, calls } = page();
  delete window.va;
  window.trackEasterEgg('header_boy', 'hover');
  window.va = (...args) => calls.push(args);
  window.trackEasterEgg('header_boy', 'hover');
  assert.equal(calls.length, 1);
});

test('only tracks known links and expanded company rows', () => {
  const details = (company) => ({
    dataset: { trackCompany: company },
    open: false,
    addEventListener(type, handler) { this[type] = handler; },
  });
  const company = details('uber');
  const unknown = details('untracked');
  const { calls, handlers } = page([company, unknown]);
  assert.equal(unknown.toggle, undefined);
  company.toggle();
  company.open = true;
  company.toggle();
  company.open = false;
  company.toggle();
  const click = (dataset, type = 'click', button = 0) =>
    handlers.get(type)({ type, button, target: { closest: () => dataset && { dataset } } });
  click(null);
  click({ trackSocial: 'untagged' });
  click({ trackSocial: 'x' }, 'auxclick', 2);
  click({ trackArticle: 'pair_prompting', trackPlacement: 'writing', extra: 'unused' });
  click({ trackSocial: 'linkedin' }, 'auxclick', 1);
  assert.equal(JSON.stringify(calls), JSON.stringify([
    ['event', { name: 'work_expand', data: { company: 'uber' } }],
    ['event', { name: 'article_click', data: { article: 'pair_prompting', placement: 'writing' } }],
    ['event', { name: 'social_click', data: { network: 'linkedin' } }],
  ]));
});

test('contact events carry no data and sending requires a success receipt', async () => {
  const { calls, window } = page();
  function element() {
    return {
      handlers: {}, value: 'This belongs only in the contact request',
      setAttribute() {}, reset() {}, closest: () => element(), focus() {},
      getBoundingClientRect: () => ({ width: 0, height: 0 }),
      addEventListener(type, handler) { this.handlers[type] = handler; },
    };
  }
  const toggle = element(), panel = element(), form = element(), send = element();
  toggle.querySelector = () => null;
  panel.querySelector = (selector) => selector === '.contact-close' ? element() : null;
  form.querySelector = () => send;
  const ids = {
    'contact-panel': panel, 'contact-form': form, 'contact-message': element(),
    'contact-count': element(), 'contact-status': element(),
  };
  const document = {
    querySelector: () => toggle, getElementById: (id) => ids[id], addEventListener() {},
  };
  const results = [
    { ok: false, status: 502, json: async () => ({ ok: false }) },
    { ok: true, json: async () => ({}) },
    { ok: true, json: async () => ({ ok: true, private: 'do not forward' }) },
  ];
  runInNewContext(readFileSync(new URL('../assets/contact.js', import.meta.url), 'utf8'), {
    window, document, addEventListener() {},
    matchMedia: () => ({ matches: true, addEventListener() {} }),
    location: { hostname: 'example.test' },
    FormData: class { *[Symbol.iterator]() { yield ['email', 'test@example.test']; } },
    fetch: async () => results.shift(),
  });
  toggle.handlers.click({ detail: 1 });
  for (let i = 0; i < 3; i++) await form.handlers.submit({ preventDefault() {} });
  toggle.handlers.click({ detail: 1 });
  assert.equal(JSON.stringify(calls), JSON.stringify([
    ['event', { name: 'contact_open' }],
    ['event', { name: 'contact_sent' }],
  ]));
});
