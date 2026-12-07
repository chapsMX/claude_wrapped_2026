# Claude Wrapped 2026

Wrapped anual del uso de Claude. Los datos se procesan en el dispositivo del usuario; al servidor solo llegan estadísticas agregadas cuando compra la figura impresa.

## Estructura

- `packages/core`: motor de estadísticas (TypeScript, sin dependencias, corre en navegador y Node).
  - `parseClaudeAiExport`: lee `conversations.json` del export de claude.ai.
  - `createClaudeCodeParser`: lee los `.jsonl` de `~/.claude/projects` (lo usa el CLI).
  - `mergeAggregates`: suma ambas fuentes en un solo Wrapped.
  - `deriveStats`: números finales para la tarjeta, el empaque y el PDF.
  - `archetypes.ts`: reglas y umbrales de los 8 arquetipos.

## Comandos

```bash
npm install
npm test
npm run typecheck
npm run sample -- --zip ruta/conversations.json --cc ~/.claude/projects --tz America/Mexico_City
```
