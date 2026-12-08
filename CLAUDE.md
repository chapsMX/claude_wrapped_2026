# Claude Wrapped 2026 — reglas del repo

Producto de Chaps (México): un Wrapped anual del uso de Claude. Son dos Wrappeds separados, uno por servicio: claude.ai (`/claude-ai`, el principal) y Claude Code (`/claude-code`). Nunca se suman. Gratis: una tarjeta para redes. De pago: figura impresa en 3D en un empaque con todas las stats (edición limitada de 750 por servicio, solo envíos a México).

## Reglas que no se rompen

- **Privacidad:** el contenido de los chats nunca sale del dispositivo del usuario. Todo se procesa en el navegador (o en el CLI). Al servidor solo llegan estadísticas agregadas, y solo al comprar.
- **No guardamos datos de usuarios** más allá del PDF generado y la relación pedido ↔ número de edición. Los datos de envío viven en Shopify.
- **Año fijo: 2026.** Todo se filtra a 2026 en la zona horaria del usuario.
- **UI y copy en español (México), informal.**
- `packages/core` no tiene dependencias y corre en navegador y Node. Toda la lógica de stats vive ahí; las apps solo la consumen.
- Los números que muestra cualquier tarjeta, empaque o PDF salen de `deriveStats()`. No calcular stats en la UI.
- La marca y el diseño no imitan a Anthropic: nada de mascota de Claude Code. El logo de Claude solo va junto al título de la landing y a "CLAUDE WRAPPED // 2026" en el header (`apps/web/components/ClaudeMark.tsx`), y en los íconos del sitio (favicon, apple-touch e íconos de la app), decisión de Chaps; no se usa en la tarjeta para compartir, el empaque, la imagen OG ni el PDF. Siempre lleva "No afiliado a Anthropic".

## Comandos

```bash
npm install
npm test          # tests de packages/core
npm run typecheck
npm run sample -- --zip ruta/conversations.json --cc ~/.claude/projects --tz America/Mexico_City
```

## Docs

- `docs/HANDOFF-web.md`: especificación de la web (siguiente tarea).
- `design/packaging/`: fuente del diseño del empaque (frente, reverso y hojas carta para imprimir). Es la referencia visual exacta.
