# Claude Code Wrapped 2026

Tu 2026 con Claude Code, en una tarjeta para compartir o en una edición de colección con figura física. Más en [antwrapped.com](https://www.antwrapped.com).

```bash
npx claude-code-wrapped-2026
```

Lee tus sesiones de Claude Code (`~/.claude/projects`) en tu compu, cuenta tus números de 2026 y abre tu Wrapped en el navegador.

**Tus chats nunca salen de tu compu.** El comando no se conecta a ningún servidor: solo cuenta (horas, líneas de código, sesiones, tokens…). Esos números viajan en el `#` del link que abre, y el navegador no manda esa parte a ningún servidor.

## Opciones

| Opción | Qué hace |
|---|---|
| `--dir <carpeta>` | Dónde están tus sesiones (por defecto `~/.claude/projects`, o `$CLAUDE_CONFIG_DIR/projects`) |
| `--tz <zona>` | Zona horaria, ej. `America/Mexico_City` (por defecto la de tu compu) |
| `--no-open` | No abre el navegador; solo imprime el link |
| `-v`, `--version` | Versión |
| `-h`, `--help` | Ayuda |

Requiere Node.js 18 o más nuevo.

No afiliado a Anthropic.
