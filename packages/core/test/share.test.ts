import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeAggregate, emptyAggregate, encodeAggregate, payloadFromHash } from '../src/index.ts';
import type { Aggregate } from '../src/index.ts';

function sample(): Aggregate {
  const agg = emptyAggregate(2026, 'America/Mexico_City', 'claude-code');
  agg.chats = 7;
  agg.messagesHuman = 40;
  agg.tokens.input = 1234;
  agg.daily[10] = 5;
  agg.hourWeekday[2]![13] = 3;
  agg.toolCalls = { Edit: 12, 'mcp__blender__run': 4 };
  agg.responseHistogram = { '12': 3, m15: 1 };
  agg.longestChat = { messages: 30, date: '2026-01-11' };
  agg.firstActivity = '2026-01-11';
  return agg;
}

test('share: round-trips an aggregate', async () => {
  const agg = sample();
  const payload = await encodeAggregate(agg);
  assert.match(payload, /^[A-Za-z0-9_-]+$/);
  assert.deepEqual(await decodeAggregate(payload), agg);
});

test('share: payload is compact enough for a URL', async () => {
  const payload = await encodeAggregate(sample());
  assert.ok(payload.length < 2000, `payload length ${payload.length}`);
});

test('share: rejects garbage', async () => {
  await assert.rejects(decodeAggregate('not*base64'), /dañado/);
  await assert.rejects(decodeAggregate('AAAA'), /dañado/);
});

test('share: rejects wrong schema and year', async () => {
  const otherSchema = { ...sample(), schema: 2 } as unknown as Aggregate;
  await assert.rejects(decodeAggregate(await encodeAggregate(otherSchema)), /otra versión/);
  const otherYear = { ...sample(), year: 2025 };
  await assert.rejects(decodeAggregate(await encodeAggregate(otherYear)), /solo cuenta 2026/);
});

test('share: rejects malformed fields', async () => {
  const shortDaily = { ...sample(), daily: [1, 2, 3] };
  await assert.rejects(decodeAggregate(await encodeAggregate(shortDaily)), /daily/);
  const negative = { ...sample(), chats: -1 };
  await assert.rejects(decodeAggregate(await encodeAggregate(negative)), /chats/);
});

test('share: reads d from a hash', () => {
  assert.equal(payloadFromHash('#d=abc_-'), 'abc_-');
  assert.equal(payloadFromHash('#x=1&d=zz'), 'zz');
  assert.equal(payloadFromHash(''), null);
  assert.equal(payloadFromHash('#d='), null);
});
