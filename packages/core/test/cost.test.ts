import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  apiCostUsd,
  codeLinesInText,
  codeLinesInToolInput,
  deriveStats,
  emptyAggregate,
  energyKwh,
  MAX_RESPONSE_SECONDS,
  mergeAggregates,
  parseClaudeAiExport,
} from '../src/index.ts';

const opts = { year: 2026, timeZone: 'America/Mexico_City' };

test('code lines: counts non-empty lines in fenced blocks only', () => {
  assert.equal(codeLinesInText('texto sin código'), 0);
  assert.equal(codeLinesInText('mira:\n```ts\nconst a = 1;\n\nconst b = 2;\n```\nfin\n```\nx\n```'), 3);
});

test('code lines: file and code tools count, shell commands do not', () => {
  assert.equal(codeLinesInToolInput('create_file', { path: '/a', file_text: 'a\nb\n\nc' }), 3);
  assert.equal(codeLinesInToolInput('str_replace', { old_str: 'x', new_str: 'y\nz' }), 2);
  assert.equal(codeLinesInToolInput('Write', { file_path: '/a', content: 'l1\nl2' }), 2);
  assert.equal(codeLinesInToolInput('MultiEdit', { edits: [{ new_string: 'a' }, { new_string: 'b\nc' }] }), 3);
  assert.equal(codeLinesInToolInput('execute_blender_code', { code: 'import bpy\nbpy.ops.x()' }), 2);
  assert.equal(codeLinesInToolInput('bash_tool', { command: 'ls -la\npwd' }), 0);
  assert.equal(codeLinesInToolInput('memory_write', { content: 'nota' }), 0);
});

test('claude.ai: context grows with the conversation; code lines come from text and tools', () => {
  const agg = parseClaudeAiExport(
    [
      {
        created_at: '2026-03-01T18:00:00Z',
        chat_messages: [
          { sender: 'human', created_at: '2026-03-01T18:00:00Z', content: [{ type: 'text', text: 'h'.repeat(400) }] },
          { sender: 'assistant', created_at: '2026-03-01T18:00:05Z', content: [{ type: 'text', text: '```\nuno\ndos\n```' + 'a'.repeat(385) }] },
          { sender: 'human', created_at: '2026-03-01T18:01:00Z', content: [{ type: 'text', text: 'h'.repeat(400) }] },
          {
            sender: 'assistant',
            created_at: '2026-03-01T18:01:05Z',
            content: [
              { type: 'tool_use', name: 'create_file', input: { file_text: 'x\ny\nz' } },
              { type: 'text', text: 'b'.repeat(400) },
            ],
          },
        ],
      },
    ],
    opts,
  );
  // reply 1 reads 400 chars, reply 2 reads 400 + 400 + 400 = 1200 → 1600 chars ≈ 400 tokens
  assert.equal(agg.tokens.estimatedContext, 400);
  assert.equal(agg.tokens.estimatedOutput, 200);
  assert.equal(agg.codeLines, 5);
});

test('cost and energy: Sonnet-class prices and per-token factors', () => {
  const agg = emptyAggregate(2026, 'UTC', 'claude-code');
  agg.tokens.input = 1_000_000;
  agg.tokens.output = 1_000_000;
  agg.tokens.cacheRead = 10_000_000;
  agg.tokens.cacheWrite = 1_000_000;
  assert.equal(apiCostUsd(agg), 3 + 15 + 3 + 3.75);
  // (1M×0.6 + 2M×0.3 + 10M×0.03) Wh / 1000 = 1.5 kWh
  assert.equal(energyKwh(agg), 1.5);
  const stats = deriveStats(agg);
  assert.equal(stats.cost.usd, 24.75);
  assert.equal(stats.energyKwh, 1.5);
});

test('merge: sums code lines and estimated token parts', () => {
  const a = emptyAggregate(2026, 'UTC', 'claude-ai');
  a.codeLines = 10;
  a.tokens.estimatedContext = 5;
  const b = emptyAggregate(2026, 'UTC', 'claude-code');
  b.codeLines = 7;
  b.tokens.estimatedContext = 1;
  const m = mergeAggregates(a, b);
  assert.equal(m.codeLines, 17);
  assert.equal(m.tokens.estimatedContext, 6);
});

test('max response: capped at one hour is flagged, below it is not', async () => {
  const { recordResponse } = await import('../src/aggregate.ts');
  const agg = emptyAggregate(2026, 'America/Mexico_City', 'claude-ai');
  recordResponse(agg, 1440);
  assert.equal(deriveStats(agg).maxResponseCapped, false);
  assert.equal(deriveStats(agg).maxResponseSeconds, 1440);
  recordResponse(agg, 5 * 3600);
  const s = deriveStats(agg);
  assert.equal(s.maxResponseSeconds, MAX_RESPONSE_SECONDS);
  assert.equal(s.maxResponseCapped, true);
});
