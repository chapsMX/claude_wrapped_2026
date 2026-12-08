import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deriveStats, emptyAggregate, mergeAggregates, pickArchetype } from '../src/index.ts';
import type { Aggregate } from '../src/types.ts';

function codeAgg(toolCalls: Record<string, number>, night = 0, human = 100): Aggregate {
  const agg = emptyAggregate(2026, 'America/Mexico_City', 'claude-code');
  agg.messagesHuman = human;
  agg.messagesAssistant = human;
  agg.nightMessages = night;
  agg.toolCalls = toolCalls;
  return agg;
}

const cases: [string, Record<string, number>, string][] = [
  ['refactorizador', { Edit: 300, MultiEdit: 50, Read: 300, Bash: 200 }, '350 ediciones de código. Lo tuyo es dejarlo mejor de lo que estaba.'],
  ['explorador', { Read: 900, Grep: 100, Bash: 300, Edit: 200 }, '1,000 lecturas y búsquedas en tu código. Primero entiendes, luego tocas.'],
  ['operador', { Bash: 800, BashOutput: 20, Read: 400, Edit: 300 }, '820 comandos en la terminal. Tu IA corre, prueba y despliega contigo.'],
  ['constructor', { Write: 300, Edit: 200, Read: 300 }, '300 archivos creados desde cero.'],
  ['delegador', { Task: 150, Agent: 50, Edit: 300, Read: 400 }, '200 subagentes lanzados. Sabes repartir el trabajo.'],
  ['investigador', { WebSearch: 200, WebFetch: 50, Edit: 300, Read: 300 }, '250 búsquedas y lecturas web. Nada se te queda sin investigar.'],
];

for (const [id, tools, description] of cases) {
  test(`claude code archetype: ${id}`, () => {
    const a = pickArchetype(codeAgg(tools), 'claude-code');
    assert.equal(a.id, id);
    assert.equal(a.description, description);
  });
}

test('claude code archetype: búho wins over tools', () => {
  const a = pickArchetype(codeAgg({ Task: 500 }, 30, 100), 'claude-code');
  assert.equal(a.id, 'buho');
  assert.equal(a.name, 'El Búho');
  assert.equal(a.description, '30% de tus mensajes salieron entre la medianoche y las 6 am.');
});

test('claude code archetype: no tools falls back to operador', () => {
  assert.equal(pickArchetype(codeAgg({}), 'claude-code').id, 'operador');
});

test('claude code archetypes are never the claude.ai ones (and vice versa)', () => {
  assert.notEqual(pickArchetype(codeAgg({}), 'claude-code').id, 'conversador');
  const ai = emptyAggregate(2026, 'America/Mexico_City', 'claude-ai');
  ai.messagesHuman = 10;
  ai.messagesAssistant = 10;
  ai.toolCalls = { Edit: 300 };
  assert.equal(deriveStats(ai).archetype.id, 'dev');
});

test('deriveStats: carries the source, counts subagents, refuses a mix', () => {
  const stats = deriveStats(codeAgg({ Task: 3, Agent: 2 }));
  assert.equal(stats.source, 'claude-code');
  assert.equal(stats.tools.subagents, 5);
  const ai = emptyAggregate(2026, 'America/Mexico_City', 'claude-ai');
  assert.throws(() => deriveStats(mergeAggregates(ai, codeAgg({}))), /una sola fuente/);
});
