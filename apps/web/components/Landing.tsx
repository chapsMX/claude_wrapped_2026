'use client';
import { useRef, useState } from 'react';
import { Dropzone } from './Dropzone';

export function CliCommand() {
  const [copied, setCopied] = useState(false);
  return (
    <div className="cmd">
      <span>npx cwrapped</span>
      <button
        className="btn ghost small"
        onClick={() => {
          void navigator.clipboard?.writeText('npx cwrapped').then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          });
        }}
      >
        {copied ? 'copiado' : 'copiar'}
      </button>
    </div>
  );
}

export function ClaudeAiSteps() {
  return (
    <ol className="steps">
      <li>
        Entra a <b>claude.ai</b> en el navegador, da clic en tus iniciales (abajo a la izquierda) y abre <b>Settings</b>.
      </li>
      <li>
        Ve a <b>Privacy</b> y da clic en <b>Export data</b>.
      </li>
      <li>Claude te manda un correo con el enlace de descarga; puede tardar unos minutos.</li>
      <li>
        Descarga y busca el archivo <b>conversations-000.zip</b>. Súbelo aquí tal cual, sin descomprimir. Si se
        descargó como <b>.dms</b>, también funciona: súbelo así. Los demás archivos del export no hacen falta.
      </li>
    </ol>
  );
}

/** "How do I download my data" modal, opened from the claude.ai option and the FAQ. */
export function useExportHelp() {
  const ref = useRef<HTMLDialogElement>(null);
  const open = () => ref.current?.showModal();
  const close = () => ref.current?.close();
  const dialog = (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby="export-help-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="modal-body">
        <button className="modal-close" onClick={close} aria-label="Cerrar">
          ×
        </button>
        <h2 id="export-help-title">¿Cómo descargo mi información de claude.ai?</h2>
        <p className="modal-sub">Tu archivo se lee en este dispositivo y nunca se sube.</p>
        <h3>claude.ai (en el navegador)</h3>
        <ClaudeAiSteps />
        <div className="modal-note">
          Solo leemos <b>conversations-000.zip</b>, y de ahí solo contamos: chats, mensajes, palabras, horarios y
          herramientas. El texto de tus chats no se guarda ni se manda a ningún lado. ¿Usas la app de escritorio o el
          celular? El export se pide desde claude.ai en el navegador.
        </div>
      </div>
    </dialog>
  );
  return { open, dialog };
}

const FAQ: { q: string; a: (openHelp: () => void) => React.ReactNode }[] = [
  {
    q: '¿Qué información voy a poder ver?',
    a: () => (
      <>
        Las horas que Claude trabajó por ti, tu racha más larga, tus días activos, tu mejor mes, las líneas de código que
        escribió, lo que habría costado tu año en la API, la energía estimada, tus chats, palabras y tokens, tus
        horarios, las herramientas que más usaste y tu arquetipo. Gasto, energía y tokens de claude.ai son estimados. La
        tarjeta gratis trae lo principal; el empaque de la figura trae todo.
      </>
    ),
  },
  {
    q: '¿Es seguro usar Claude Wrapped?',
    a: () => (
      <>
        Sí. El archivo se procesa en tu navegador y solo se cuentan números: no lo subimos y no guardamos nada. Puedes
        comprobarlo en las herramientas de desarrollador (pestaña Network) mientras procesas tu ZIP. Si compras la
        figura, solo se mandan las estadísticas ya contadas para imprimir tu empaque, nunca el texto de tus chats.
      </>
    ),
  },
  {
    q: '¿Este es un proyecto oficial de Anthropic?',
    a: () => <>No. Claude Wrapped es un proyecto independiente hecho en México y no está afiliado a Anthropic.</>,
  },
  {
    q: '¿Cómo exporto mi data?',
    a: (openHelp) => (
      <>
        Desde claude.ai: Settings → Privacy → Export data, y te llega un correo con el ZIP.{' '}
        <button className="linkbtn" onClick={openHelp}>
          Ver los pasos completos
        </button>
        . Si usas Claude Code, corre <code>npx cwrapped</code> en tu terminal: cuenta todo en tu compu y abre esta
        página con tus números.
      </>
    ),
  },
];

export function Landing({ onFile }: { onFile: (f: File) => void }) {
  const help = useExportHelp();
  return (
    <>
      <section className="hero">
        <h1>
          Claude Wrapped <em>2026</em>
        </h1>
        <div className="lime-rule" aria-hidden />
        <p>
          Claude Wrapped es el resumen anual personalizado de tu trabajo y conversaciones con Claude. De forma gráfica
          podrás ver tus horas de trabajo, tu racha, mes, tokens, etc. Tomamos la información de claude.ai y Claude Code.
          La data nunca sale de tu navegador y nosotros no guardamos información.
        </p>
      </section>

      <section className="how">
        <h2 className="h2">¿Cómo obtener mi Wrapped?</h2>
        <p className="lead">
          Tenemos dos opciones: descargando el historial de conversaciones desde tu cuenta de claude.ai (es seguro: la
          información es solo de lectura y no se sube a nuestros servidores) o bien desde una terminal, para usuarios
          experimentados.
        </p>
        <div className="paths">
          <div className="panel">
            <span className="label">// opción 1</span>
            <h3 className="h2">claude.ai</h3>
            <Dropzone onFile={onFile} />
            <button className="linkbtn help-link" onClick={help.open}>
              ¿Cómo descargo mi información de claude.ai?
            </button>
          </div>
          <div className="panel">
            <span className="label">// opción 2 · usuarios experimentados</span>
            <h3 className="h2">Claude Code</h3>
            <ol className="steps">
              <li>Abre tu terminal y corre:</li>
            </ol>
            <CliCommand />
            <ol className="steps" start={2}>
              <li>Lee tus logs locales, cuenta todo en tu compu y abre esta página con tus números.</li>
              <li>¿También usas claude.ai? Después podrás sumar tu ZIP.</li>
            </ol>
          </div>
        </div>
      </section>

      <section className="faq">
        <h2 className="h2">Preguntas frecuentes</h2>
        {FAQ.map((item) => (
          <details key={item.q}>
            <summary>{item.q}</summary>
            <p>{item.a(help.open)}</p>
          </details>
        ))}
      </section>

      {help.dialog}
    </>
  );
}
