# Claude Wrapped 2026

Wrapped anual del uso de Claude, en [antwrapped.com](https://www.antwrapped.com). Son dos Wrappeds separados, uno por servicio, y nunca se suman:

- **claude.ai** (`/claude-ai`): se arma con el export de datos de claude.ai.
- **Claude Code** (`/claude-code`): se arma con las sesiones de `~/.claude/projects`, con el CLI o eligiendo la carpeta en la web.

Gratis: una tarjeta para compartir en redes. De pago: una figura impresa en 3D en un empaque con todas las stats (edición limitada de 750 por servicio, solo envíos a México).

**Privacidad:** el contenido de los chats nunca sale del dispositivo. Todo se procesa en el navegador o en el CLI. Al servidor solo llegan estadísticas agregadas, y solo al comprar.

No afiliado a Anthropic.

## Tarjetas de muestra

Con datos simulados:

![Tarjeta de claude.ai con datos simulados](docs/img/tarjeta-claude-ai.png)

![Tarjeta de Claude Code con datos simulados](docs/img/tarjeta-claude-code.png)

Cada tarjeta sale en dos formatos: X (1200×675) e Historias (1080×1920).

## Estructura

- `packages/core`: motor de estadísticas (TypeScript, sin dependencias, corre en navegador y Node). Todos los números que muestra cualquier tarjeta, empaque o PDF salen de aquí.
  - `parseClaudeAiExport`: lee `conversations.json` del export de claude.ai.
  - `createClaudeCodeParser`: lee los `.jsonl` de `~/.claude/projects`.
  - `deriveStats`: números finales para la tarjeta, el empaque y el PDF. Un Wrapped es de una sola fuente.
  - `encodeAggregate` / `decodeAggregate`: el contrato entre el CLI y la web (`/claude-code#d=…`).
  - `archetypes.ts`: reglas y umbrales de los arquetipos.
  - `cost.ts`: precios y referencia de energía de los estimados, con su fuente.
- `packages/cli`: el CLI `claude-code-wrapped-2026`, publicado en npm. Lee las sesiones en la compu y abre la web con los números en el `#` del link.
- `apps/web`: la web (Next.js). Landing, resultados, tarjeta para compartir, preview del empaque, checkout de Shopify y el webhook de pedidos pagados (número de edición, PDF para imprimir, respaldo en Drive).
- `design/packaging/`: fuente del diseño del empaque.

## CLI

```bash
npx claude-code-wrapped-2026
```

Opciones: `--dir <carpeta>`, `--tz <zona>`, `--no-open`. Para probarlo contra la web local: `--url http://localhost:3000`.

Para publicar una versión nueva: sube `version` en `packages/cli/package.json` y corre `npm publish -w claude-code-wrapped-2026` (el build corre solo antes de publicar).

## Comandos

```bash
npm install
npm test          # tests de packages/core y packages/cli
npm run typecheck
npm run dev       # la web en http://localhost:3000
npm run sample -- --zip ruta/conversations.json --cc ~/.claude/projects --tz America/Mexico_City
```
