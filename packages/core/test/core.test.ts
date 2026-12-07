import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClaudeCodeParser, deriveStats, mergeAggregates, parseClaudeAiExport } from '../src/index.ts';

const opts = { year: 2026, timeZone: 'America/Mexico_City' };

const line = (o: object) => JSON.stringify(o);

function claudeCodeSample() {
  const p = createClaudeCodeParser(opts);
  p.addFile(
    [
      line({ type: 'user', sessionId: 's1', timestamp: '2026-03-10T20:00:00Z', message: { role: 'user', content: 'arregla el build' } }),
      // assistant reply split in two lines sharing message.id: counted once
      line({ type: 'assistant', sessionId: 's1', timestamp: '2026-03-10T20:00:05Z', message: { id: 'a1', role: 'assistant', usage: { input_tokens: 100, output_tokens: 50, cache_read_input_tokens: 9000 }, content: [{ type: 'text', text: 'Voy a revisar' }] } }),
      line({ type: 'assistant', sessionId: 's1', timestamp: '2026-03-10T20:00:06Z', message: { id: 'a1', role: 'assistant', usage: { input_tokens: 100, output_tokens: 50 }, content: [{ type: 'tool_use', name: 'Edit', input: { file_path: '/x/a.ts' } }] } }),
      // tool result: not a human message
      line({ type: 'user', sessionId: 's1', timestamp: '2026-03-10T20:00:07Z', message: { role: 'user', content: [{ type: 'tool_result', content: 'ok' }] } }),
      line({ type: 'assistant', sessionId: 's1', timestamp: '2026-03-10T20:00:30Z', message: { id: 'a2', role: 'assistant', usage: { input_tokens: 10, output_tokens: 20 }, content: [{ type: 'text', text: 'Listo' }] } }),
      // slash command plumbing: ignored
      line({ type: 'user', sessionId: 's1', timestamp: '2026-03-10T20:01:00Z', message: { role: 'user', content: '<command-name>/clear</command-name>' } }),
      // other year: ignored
      line({ type: 'user', sessionId: 's2', timestamp: '2025-12-31T12:00:00Z', message: { role: 'user', content: 'viejo' } }),
      'not json',
    ].join('\n'),
  );
  return p.finish();
}

test('Claude Code: dedupes split replies, ignores plumbing and other years', () => {
  const agg = claudeCodeSample();
  assert.equal(agg.messagesHuman, 1);
  assert.equal(agg.messagesAssistant, 2);
  assert.equal(agg.chats, 1);
  assert.deepEqual(agg.tokens, { input: 110, output: 70, cacheRead: 9000, cacheWrite: 0, estimated: 0, estimatedContext: 0, estimatedOutput: 0 });
  assert.equal(agg.codeLines, 0);
  assert.equal(agg.toolCalls.Edit, 1);
  assert.equal(agg.files, 1);
  assert.equal(agg.workSeconds, 30);
  // 20:00 UTC = 14:00 in Mexico City, a Tuesday
  assert.equal(agg.hourWeekday[1]?.[14], 1);
});

test('claude.ai export: counts messages, words, tools and response time', () => {
  const agg = parseClaudeAiExport(
    [
      {
        created_at: '2026-06-05T18:00:00Z',
        chat_messages: [
          { sender: 'human', created_at: '2026-06-05T18:00:00Z', content: [{ type: 'text', text: 'hola qué tal' }], files: [{}] },
          {
            sender: 'assistant',
            created_at: '2026-06-05T18:00:01Z',
            content: [
              { type: 'thinking', thinking: 'x'.repeat(40), stop_timestamp: '2026-06-05T18:00:04Z' },
              { type: 'tool_use', name: 'mcp__remote-devices__Blender__execute_blender_code' },
              { type: 'text', text: 'Hola, todo bien', stop_timestamp: '2026-06-05T18:00:12Z' },
            ],
          },
        ],
      },
      { created_at: '2026-06-06T18:00:00Z', chat_messages: [] },
    ],
    opts,
  );
  assert.equal(agg.chats, 1);
  assert.equal(agg.wordsHuman, 3);
  assert.equal(agg.wordsAssistant, 3);
  assert.equal(agg.workSeconds, 12);
  assert.equal(agg.files, 1);
  const stats = deriveStats(agg);
  assert.equal(stats.archetype.id, 'escultor');
  assert.equal(stats.tokens.isEstimate, true);
});

test('merge: sums counters and recomputes derived stats', () => {
  const a = claudeCodeSample();
  const b = claudeCodeSample();
  const merged = mergeAggregates(a, b);
  assert.equal(merged.messagesHuman, 2);
  assert.equal(merged.chats, 2);
  const stats = deriveStats(merged);
  assert.equal(stats.activeDays, 1);
  assert.equal(stats.tokens.total, 360);
  assert.equal(stats.tokens.isEstimate, false);
});

test('archetypes: búho and conversador rules', () => {
  const night = parseClaudeAiExport(
    [{ created_at: '2026-02-01T08:00:00Z', chat_messages: [{ sender: 'human', created_at: '2026-02-01T08:00:00Z', content: [{ type: 'text', text: 'hola' }] }, { sender: 'assistant', created_at: '2026-02-01T08:00:05Z', content: [{ type: 'text', text: 'hola' }] }] }],
    opts,
  );
  // 08:00 UTC = 02:00 in Mexico City
  assert.equal(deriveStats(night).archetype.id, 'buho');
  const day = parseClaudeAiExport(
    [{ created_at: '2026-02-01T18:00:00Z', chat_messages: [{ sender: 'human', created_at: '2026-02-01T18:00:00Z', content: [{ type: 'text', text: 'hola' }] }, { sender: 'assistant', created_at: '2026-02-01T18:00:05Z', content: [{ type: 'text', text: 'hola' }] }] }],
    opts,
  );
  assert.equal(deriveStats(day).archetype.id, 'conversador');
});
