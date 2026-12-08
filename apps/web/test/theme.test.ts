import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { themes } from '../lib/theme.ts';

const COLOR = /^(#[0-9A-F]{6}|rgba\(\d+,\d+,\d+,0?\.\d+\))$/i;

test('both themes define the same tokens, all valid colors', () => {
  const keys = Object.keys(themes.claro).sort();
  assert.deepEqual(Object.keys(themes.oscuro).sort(), keys);
  for (const [name, t] of Object.entries(themes)) {
    assert.equal(t.levels.length, 5, name);
    for (const [k, v] of Object.entries(t)) {
      if (k === 'levels') for (const c of v as string[]) assert.match(c, COLOR, `${name}.levels`);
      else if (k === 'dots' && v === null) continue;
      else assert.match(String(v), COLOR, `${name}.${k}`);
    }
  }
});

test('light theme has no black or lime', () => {
  const all = JSON.stringify(themes.claro).toUpperCase();
  for (const c of ['#000000', '#0D0F12', '#C6FF3D']) assert.ok(!all.includes(c), c);
});

for (const name of ['claro', 'oscuro'] as const) {
  test(`${name}: pack and cards render with its colors`, () => {
    const web = fileURLToPath(new URL('..', import.meta.url));
    const html = execFileSync(process.execPath, ['--import', 'tsx', 'test/render-theme.tsx'], {
      cwd: web,
      env: { ...process.env, NEXT_PUBLIC_THEME: name, TSX_TSCONFIG_PATH: 'tsconfig.json' },
      encoding: 'utf8',
    });
    const t = themes[name];
    for (const c of [t.page, t.accent, t.ink, t.euroslot]) assert.ok(html.includes(c), `${name} uses ${c}`);
    assert.ok(html.includes('@chaps'));
    const other = themes[name === 'claro' ? 'oscuro' : 'claro'];
    assert.ok(!html.includes(other.page), `${name} doesn't use ${other.page}`);
  });
}
