'use client';
import { Preview } from './Preview';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { Source } from '@cwrapped/core';
import { Dropzone } from './Dropzone';
import { canPickDirectory, fromFileList, pickClaudeFolder, type Picked } from '@/lib/inputs';
import { SOURCE_ORDER, SOURCES } from '@/lib/sources';
import { ClaudeMark } from './ClaudeMark';
import { ExportHelp } from './ExportHelp';
import { sourceParam, track } from '@/lib/analytics';

const CLI_COMMAND = 'npx claude-code-wrapped-2026';

/** The terminal command with a copy button. If the clipboard is blocked, selects the text instead. */
function CliCommand() {
  const [copied, setCopied] = useState(false);
  const textRef = useRef<HTMLSpanElement>(null);
  const copy = async () => {
    track('cli_command_copied');
    try {
      await navigator.clipboard.writeText(CLI_COMMAND);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const el = textRef.current;
      if (!el) return;
      const range = document.createRange();
      range.selectNodeContents(el);
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(range);
    }
  };
  return (
    <div className="cmd">
      <span ref={textRef}>{CLI_COMMAND}</span>
      <button type="button" className="cmd-copy" onClick={copy} aria-label="Copiar comando">
        {copied ? 'copiado' : 'copiar'}
      </button>
    </div>
  );
}

export function Hero({ source }: { source: Source }) {
  return (
    <section className="hero">
      <h1>
        <ClaudeMark className="title-mark" />
        <span>
          Claude Wrapped <em>2026</em>
        </span>
      </h1>
      <div className="lime-rule" aria-hidden />
      <p>
        Tu 2026 con Claude, en una tarjeta gratis para compartir o en una <b>edición de colección con figura física</b> y
        todas tus stats, limitada a 750 piezas. Elige tu Wrapped de claude.ai (tus conversaciones) o de Claude Code (tus
        sesiones programando). Tus chats y tus datos de Claude nunca salen de tu dispositivo.
      </p>
      <Preview source={source} />
    </section>
  );
}

export function Tabs({ current }: { current: Source }) {
  return (
    <nav className="tabs" aria-label="Elige tu Wrapped">
      {SOURCE_ORDER.map((s) => (
        <Link
          key={s}
          href={SOURCES[s].path}
          aria-current={s === current ? 'page' : undefined}
          className="tab"
          onClick={() => s !== current && track('tab_selected', { source: sourceParam(s) })}
        >
          {SOURCES[s].label}
        </Link>
      ))}
    </nav>
  );
}

function ClaudeAiPanel({ onPick }: { onPick: (p: Picked[]) => void }) {
  return (
    <section className="panel source-panel">
      <div className="source-cols">
        <div className="source-main">
          <span className="label">// claude.ai</span>
          <h2 className="h2">Tus conversaciones del año en claude.ai</h2>
          <ol className="steps">
            <li>
              En claude.ai ve a <b>Settings → Privacy → Export data</b> y elige <b>Custom</b>: del{' '}
              <b>1 de enero de 2026</b> a hoy.
            </li>
            <li>
              Autoriza la descarga en el correo que te llega y vuelve a dar <b>Export</b> en claude.ai.
            </li>
            <li>
              Del correo <b>“Your data is ready for download”</b> baja el <b>.json</b> y suéltalo aquí. Te damos el
              enlace a tu ZIP.
            </li>
          </ol>
          <ExportHelp />
        </div>
        <div className="source-side">
          <Dropzone
            onPick={(picked, method) => {
              const zip = picked.some((p) => /\.(zip|dms)$/i.test(p.file.name));
              track('file_selected', { source: 'claude_ai', method, file_type: zip ? 'zip' : 'json' });
              onPick(picked);
            }}
            title="Suelta aquí el .json del correo"
            hint="o tu conversations-000.zip · da clic para elegirlo"
            accept=".zip,.dms,.json,application/zip,application/json"
          />
          <p className="privacy-note">Tus chats se leen en tu navegador y nunca se suben.</p>
        </div>
      </div>
    </section>
  );
}

function ClaudeCodePanel({ onPick, onError }: { onPick: (p: Picked[]) => void; onError: (m: string) => void }) {
  const fallback = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // Not in React's typings; the fallback for Safari and Firefox.
    fallback.current?.setAttribute('webkitdirectory', '');
  }, []);

  const browse = async () => {
    if (!canPickDirectory()) {
      fallback.current?.click();
      return;
    }
    try {
      const picked = await pickClaudeFolder();
      if (picked) {
        track('folder_selected', { source: 'claude_code', method: 'directory_picker' });
        onPick(picked);
      }
    } catch {
      onError('No pudimos abrir esa carpeta. Intenta de nuevo o arrástrala aquí.');
    }
  };

  return (
    <section className="panel source-panel">
      <div className="source-cols">
        <div className="source-main">
          <span className="label">// Claude Code</span>
          <h2 className="h2">Tus sesiones del año programando con Claude Code</h2>
          <p className="tip">
            <b>En Mac</b>, <code>.claude</code> es una carpeta oculta. Lo más fácil: en el selector presiona{' '}
            <b>Cmd + Shift + G</b>, escribe <code>~/.claude</code> y da Enter. Luego confirma la carpeta en el selector.
            <br />
            <b>En Windows</b>: <code>C:\Users\tu_usuario\.claude</code>.
          </p>
          <div className="cli-block">
            <span className="label">// con terminal</span>
            <CliCommand />
            <p className="label" style={{ margin: 0 }}>
              Cuenta todo en tu compu y abre esta página con tus números.
            </p>
          </div>
        </div>
        <div className="source-side">
          <Dropzone
            onPick={(picked) => {
              track('folder_selected', { source: 'claude_code', method: 'drop' });
              onPick(picked);
            }}
            onBrowse={() => void browse()}
            title="Elige tu carpeta .claude"
            hint="o arrástrala aquí · solo leemos los archivos .jsonl de la carpeta projects"
          >
            <button
              type="button"
              className="btn"
              style={{ marginTop: 8 }}
              onClick={(e) => {
                e.stopPropagation();
                void browse();
              }}
            >
              Elegir mi carpeta .claude
            </button>
          </Dropzone>
          <input
            ref={fallback}
            type="file"
            hidden
            onChange={(e) => {
              if (e.target.files?.length) {
                track('folder_selected', { source: 'claude_code', method: 'webkitdirectory' });
                onPick(fromFileList(e.target.files));
              }
              e.target.value = '';
            }}
          />
          <p className="privacy-note">Tu código y tus prompts no salen de tu compu.</p>
        </div>
      </div>
    </section>
  );
}

export function SourcePanel({
  source,
  onPick,
  onError,
}: {
  source: Source;
  onPick: (p: Picked[]) => void;
  onError: (m: string) => void;
}) {
  return source === 'claude-ai' ? (
    <ClaudeAiPanel onPick={onPick} />
  ) : (
    <ClaudeCodePanel onPick={onPick} onError={onError} />
  );
}

const FAQ: { q: string; a: React.ReactNode }[] = [
  {
    q: '¿Qué información voy a poder ver?',
    a: (
      <>
        Las horas que Claude trabajó por ti, tus días activos, las líneas de código que escribió, lo que habría costado
        tu año en la API, la energía estimada, tus chats o sesiones, palabras y tokens, tus horarios, las herramientas
        que más usaste y tu arquetipo. La tarjeta gratis trae lo principal; el empaque de la figura trae todo.
      </>
    ),
  },
  {
    q: '¿Por qué hay dos Wrappeds?',
    a: (
      <>
        Porque son dos servicios distintos: claude.ai guarda tus conversaciones y Claude Code tus sesiones programando,
        en tu compu. Cada uno tiene su tarjeta, sus arquetipos y su propia edición limitada de 750 figuras.
      </>
    ),
  },
  {
    q: '¿Es seguro usar Claude Wrapped?',
    a: (
      <>
        Sí. Tus archivos se procesan en tu navegador y solo se cuentan números: tus chats y tus datos de Claude nunca salen de tu dispositivo.
        Puedes comprobarlo en las herramientas de desarrollador (pestaña Network) mientras procesas. Si compras la
        figura, solo se mandan las estadísticas ya contadas para imprimir tu empaque, nunca el texto de tus chats ni tu
        código. Usamos Google Analytics (con cookies de medición) para saber cuánta gente usa el sitio, sin ver tus datos
        ni tus números.
      </>
    ),
  },
  {
    q: '¿Este es un proyecto oficial de Anthropic?',
    a: <>No. Claude Wrapped es un proyecto independiente hecho en México y no está afiliado a Anthropic.</>,
  },
  {
    q: '¿Cómo exporto mi data?',
    a: (
      <>
        claude.ai: Settings → Privacy → Export data, con el periodo del 1 de enero de 2026 a hoy. Autorizas por correo,
        vuelves a exportar y del segundo correo bajas un <code>.json</code> que sueltas aquí; con él te damos el enlace
        a tu <code>conversations-000.zip</code>. <ExportHelp label="Ver los pasos completos" /> Claude Code: no hay que
        exportar nada; tus sesiones ya están en la carpeta <code>.claude</code> de tu usuario.
      </>
    ),
  },
];

export function Faq() {
  return (
    <section className="faq">
      <h2 className="h2">Preguntas frecuentes</h2>
      {FAQ.map((item) => (
        <details key={item.q}>
          <summary>{item.q}</summary>
          <div className="faq-a">{item.a}</div>
        </details>
      ))}
    </section>
  );
}
