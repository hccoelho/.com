import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../assets/easter-egg-analytics.js', import.meta.url), 'utf8');
function page() {
  const calls = [];
  const window = { va: (...args) => calls.push(args) };
  runInNewContext(source, { window });
  return { window, calls };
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
