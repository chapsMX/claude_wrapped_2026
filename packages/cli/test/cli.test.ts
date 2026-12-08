import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { decodeAggregate, deriveStats } from '@cwrapped/core';
import { aggregateFiles, encodePayload, findProjectDirs, listSessionFiles, parseArgs, validTimeZone, wrappedUrl } from '../src/lib.ts';

const line = (o: object) => JSON.stringify(o);
const SESSION = [
  line({ type: 'user', sessionId: 's1', timestamp: '2026-03-10T20:00:00Z', message: { role: 'user', content: 'arregla el build' } }),
  line({ type: 'assistant', sessionId: 's1', timestamp: '2026-03-10T20:00:05Z', message: { id: 'a1', role: 'assistant', usage: { input_tokens: 100, output_tokens: 50 }, content: [{ type: 'text', text: 'Listo' }] } }),
  line({ type: 'user', sessionId: 's2', timestamp: '2025-12-31T12:00:00Z', message: { role: 'user', content: 'viejo' } }),
].join('\n');

function fakeHome() {
  const home = mkdtempSync(join(tmpdir(), 'ccw-'));
  const proj = join(home, '.claude', 'projects', '-Users-x-app');
  mkdirSync(join(proj, 'sub', 'subagents'), { recursive: true });
  writeFileSync(join(proj, 's1.jsonl'), SESSION);
  writeFileSync(join(proj, 'sub', 'subagents', 'agent.jsonl'), '');
  writeFileSync(join(proj, 'notes.txt'), 'no');
  return home;
}

test('args: defaults, values, = form and errors', () => {
  assert.deepEqual(parseArgs([]), { open: true, url: 'https://www.antwrapped.com', help: false, version: false });
  const o = parseArgs(['--dir', '/tmp/x', '--tz=America/Mexico_City', '--no-open', '--url', 'http://localhost:3000/']);
  assert.equal(o.dir, '/tmp/x');
  assert.equal(o.tz, 'America/Mexico_City');
  assert.equal(o.open, false);
  assert.equal(o.url, 'http://localhost:3000');
  assert.throws(() => parseArgs(['--dir']), /Falta el valor/);
  assert.throws(() => parseArgs(['--nope']), /No conozco/);
  assert.throws(() => parseArgs(['--url', 'javascript:alert(1)']), /http/);
});

test('time zone check', () => {
  assert.equal(validTimeZone('America/Mexico_City'), true);
  assert.equal(validTimeZone('Marte/Olympus'), false);
});

test('finds ~/.claude/projects, CLAUDE_CONFIG_DIR and --dir forms, without duplicates', () => {
  const home = fakeHome();
  const projects = join(home, '.claude', 'projects');
  assert.deepEqual(findProjectDirs(undefined, {}, home), [projects]);
  assert.deepEqual(findProjectDirs(undefined, { CLAUDE_CONFIG_DIR: join(home, '.claude') }, home), [projects]);
  assert.deepEqual(findProjectDirs(join(home, '.claude'), {}, home), [projects]);
  assert.deepEqual(findProjectDirs(projects, {}, home), [projects]);
  assert.deepEqual(findProjectDirs(undefined, {}, join(home, 'nadie')), []);
});

test('lists only .jsonl files, subagent logs included', () => {
  const files = listSessionFiles([join(fakeHome(), '.claude', 'projects')]);
  assert.equal(files.length, 2);
  assert.ok(files.every((f) => f.endsWith('.jsonl')));
});

test('reads files into one Aggregate whose link the web can decode', async () => {
  const files = listSessionFiles([join(fakeHome(), '.claude', 'projects')]);
  let progress = 0;
  const agg = await aggregateFiles(files, 'America/Mexico_City', (n) => (progress = n));
  assert.equal(progress, 2);
  assert.equal(agg.messagesHuman, 1);
  assert.equal(deriveStats(agg).source, 'claude-code');

  const payload = encodePayload(agg);
  assert.match(payload, /^[A-Za-z0-9_-]+$/);
  assert.deepEqual(await decodeAggregate(payload), agg);
  assert.equal(wrappedUrl('https://www.antwrapped.com', payload), `https://www.antwrapped.com/claude-code#d=${payload}`);
});
