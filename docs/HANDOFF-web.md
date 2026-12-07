# Handoff: web local de Claude Wrapped (paso 4)

Este documento le da a Claude Code todo lo necesario para construir la web. Léelo completo junto con `CLAUDE.md` antes de escribir código, y **confirma el plan con Chaps antes de implementar**.

---

## 1. Contexto y decisiones ya tomadas

- **Qué es:** un Wrapped 2026 de todo lo que la persona hizo con Claude. Suma dos fuentes:
  - **claude.ai:** el usuario sube `conversations-000.zip` (export oficial: Settings → Privacy → Export data). Solo ese ZIP; los demás del export no se usan.
  - **Claude Code:** el CLI `npx cwrapped` (paso 5, fuera de alcance aquí) calcula las stats localmente y abre la web con ellas en la URL.
  - Si el usuario usa las dos, **se suman** en un solo Wrapped.
- **Gratis:** **una sola tarjeta** para redes, en el formato que elija: **X 1200×675** u **historias 1080×1920**. Lleva solo los datos principales, para que dé ganas de comprar el físico.
- **De pago (paso 6, fuera de alcance):** figura impresa en 3D en un empaque con todas las stats. Edición de 750, solo México. Shopify headless.
- **Personalización:** el usuario escribe su **handle**. La figura es la misma para todos. El número de edición se asigna al pagar.
- **Idioma:** español.
- **Preview del empaque:** frente completo con sus datos y **reverso borroso** (se nota que hay mucha info, pero no se lee). *Decisión por defecto, confírmala con Chaps.*

## 2. Lo que ya existe

### `packages/core` (hecho y probado)

```ts
import {
  parseClaudeAiExport,   // (conversationsJson, { year, timeZone }) => Aggregate
  createClaudeCodeParser,// para el CLI
  mergeAggregates,       // (a, b) => Aggregate  (suma ambas fuentes)
  deriveStats,           // (aggregate) => WrappedStats  (todo lo que se muestra)
} from '@cwrapped/core';
```

- `Aggregate`: solo contadores sumables, nunca texto. Es lo que viaja (URL del CLI, carrito de Shopify).
- `WrappedStats`: números finales. Ver `packages/core/src/types.ts`.
- Probado con el export real de Chaps: 122 chats, 424,531 palabras, ~884K tokens (est.), 13.8 h de Claude trabajando, 127 días activos, racha de 12, arquetipo El Escultor 3D.

### `design/packaging/` (referencia visual exacta)

Archivos `.dc.html` (formato de Claude Design: HTML con plantillas `{{ }}`, `<sc-for>` y una clase `Component`). Úsalos como referencia de layout, colores, tipografía y copy; reimpleméntalos como componentes React que reciben `WrappedStats`.
- `Main.dc.html`: frente del empaque (590×816 px = 156×216 mm con rebase, a 96 ppi).
- `Back.dc.html`: reverso.
- `PrintFront.dc.html` / `PrintBack.dc.html`: hojas carta para imprimir (las usa el paso 6, no esta tarea).

## 3. Tarea: `apps/web`

### Stack
- Next.js (App Router) + TypeScript en `apps/web`, como workspace del monorepo. Importa `@cwrapped/core`.
- Sin backend en esta tarea: todo corre en el cliente.
- Descompresión del ZIP con `fflate`, **dentro de un Web Worker** (los exports de usuarios intensos pueden pesar cientos de MB). Si el JSON es enorme, considera parseo por streaming; como mínimo, que la UI no se congele y muestre progreso.
- Exportar la tarjeta a PNG: `html-to-image` o render con `satori`/`@vercel/og` en el cliente. Lo que dé el resultado más fiel con las fuentes.
- Fuentes: JetBrains Mono y Space Grotesk (Google Fonts, vía `next/font`).

### Flujo

1. **Landing:** qué es, por qué es privado ("tus chats nunca salen de tu compu") y dos caminos:
   - **claude.ai:** pasos para pedir el export, cómo encontrar `conversations-000.zip` en el correo, y la zona para soltar el archivo.
   - **Claude Code:** "corre `npx cwrapped` en tu terminal" (el comando aún no existe; deja el texto y el flujo de URL listo).
2. **Procesamiento:** se detecta la zona horaria con `Intl.DateTimeFormat().resolvedOptions().timeZone`, `year = 2026`. Unzip → `parseClaudeAiExport` → si ya hay stats del CLI en la URL, `mergeAggregates` → `deriveStats`. Errores claros en español (ZIP equivocado, sin datos de 2026, etc.).
3. **Handle:** campo de texto (por defecto vacío; máx. ~20 caracteres; se muestra como `@handle`).
4. **Tarjeta gratis:** selector X / historias, preview, botón "Descargar PNG" y "Copiar imagen".
5. **Preview del empaque + CTA:** frente con sus datos, reverso borroso, botón "Ordena tu figura · Edición limitada de 750". En esta tarea el botón no hace nada todavía (deja un `onOrder(aggregate, handle)` vacío).
6. Opción de **agregar la otra fuente** después de ver resultados (si vino por el CLI, soltar también el ZIP, y viceversa).

### Stats del CLI por URL (contrato para el paso 5)

Implementa en `packages/core/src/share.ts`, con tests:

```
https://<host>/#d=<payload>
payload = base64url( deflate-raw( UTF-8( JSON.stringify(aggregate) ) ) )
```
- `encodeAggregate(agg): Promise<string>` y `decodeAggregate(payload): Promise<Aggregate>`, usando `CompressionStream`/`DecompressionStream('deflate-raw')` (existen en navegadores modernos y en Node ≥ 18).
- Validar `schema === 1` y `year === 2026`; si no, error claro.
- Va en el fragmento (`#`) a propósito: el navegador no lo manda al servidor.

### Tarjeta gratis: contenido

Referencia de estilo: el "git-wrapped" (fondo negro, número protagonista enorme en lima, tiles con borde lima, gráfica de contribuciones). Mismo sistema visual que el empaque.

Contenido (todo de `WrappedStats`):
- `@handle` arriba a la izquierda, `2026` arriba a la derecha.
- Frase y número protagonista: "Este año Claude trabajó **13.8 h** por mí" (`workHours`).
- 4 tiles: **racha** (`streak` días), **días activos** (`activeDays`), **mejor mes** (`bestMonth`, nombre en español), **arquetipo** (`archetype.name`).
- Gráfica de contribuciones (`daily`, 53 semanas × 7 días, mismos niveles de color que el empaque).
- Pie: la URL del sitio y "No afiliado a Anthropic".
- **No incluir:** heatmap día × hora, herramientas, tokens, la lista de 12 stats ni la descripción del arquetipo. Eso es exclusivo del físico.

Versión X (1200×675): reacomoda en horizontal (número protagonista a la izquierda, tiles y gráfica a la derecha).

### Sistema visual (del empaque)

| Token | Valor |
|---|---|
| Fondo | `#0D0F12` (grid de puntos `#262B33`) |
| Panel | `#15181D`, borde `#262B33` |
| Texto | `#F4F5F7` / `#E8EAED`; secundario `#8A93A0`; terciario `#B8BFC9` |
| Acento | lima `#C6FF3D` |
| Niveles de contribución | `#1B1F25`, `#2F4A12`, `#5C8A1A`, `#94CC2A`, `#C6FF3D` (0 / ≤5 / ≤15 / ≤30 / >30) |
| Números grandes | Space Grotesk 700 |
| Etiquetas, datos | JetBrains Mono (estilo `// chats`, `racha_max`) |

### Fuera de alcance
CLI, Shopify, generación de PDF, panel de pedidos, Google Drive, correo, deploy.

## 4. Criterios de aceptación

- [ ] Con el `conversations-000.zip` de Chaps, la web muestra exactamente los números de `npm run sample` (122 chats, 13.8 h, racha 12, 127 días activos, junio, El Escultor 3D).
- [ ] Ningún request de red contiene datos del usuario (verificar en DevTools → Network al procesar el ZIP).
- [ ] La UI no se congela con un ZIP grande; hay indicador de progreso.
- [ ] PNG descargable en 1200×675 y 1080×1920, con fuentes correctas.
- [ ] Abrir `/#d=<payload>` generado con `encodeAggregate` muestra los resultados sin subir nada, y permite sumar un ZIP encima.
- [ ] Preview del empaque fiel a `design/packaging/Main.dc.html`, reverso borroso.
- [ ] Tests nuevos de `share.ts` pasan; `npm test` y `npm run typecheck` en verde.
- [ ] Copy en español, responsive en móvil.

## 5. Pendientes que no bloquean

- Validar `createClaudeCodeParser` con `.jsonl` reales (`~/.claude/projects/`). Chaps puede correr `npm run sample -- --cc ~/.claude/projects` y revisar si los números cuadran.
- Calibrar umbrales de arquetipos (`packages/core/src/archetypes.ts`) con más exports.
- Nombre/dominio final: por ahora `cwrapped.vercel.app`.
