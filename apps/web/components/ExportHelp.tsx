'use client';
import { useRef, useState } from 'react';
import { YEAR } from '@/lib/site';
import { MONTHS } from '@/lib/format';
import { track } from '@/lib/analytics';

/** claude.ai's date picker shows US dates (month/day/year). */
const usDate = (d: Date) => `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;

/** Step-by-step claude.ai export, as it works today: authorize by email, export again, download the .json. */
export function ExportHelp({ label = 'Ver los pasos con detalle' }: { label?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  // Computed on open (client only) so it is the day the person makes their Wrapped.
  const [today, setToday] = useState<Date | null>(null);
  const open = () => {
    setToday(new Date());
    ref.current?.showModal();
    track('instructions_opened', { source: 'claude_ai' });
  };
  const close = () => ref.current?.close();
  const to = today ? usDate(today) : '';
  const toEs = today ? `${today.getDate()} de ${MONTHS[today.getMonth()]}` : 'hoy';

  return (
    <>
      <button type="button" className="linkbtn help-link" onClick={open}>
        {label}
      </button>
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
          <h2 id="export-help-title">Cómo bajar tus datos de claude.ai</h2>
          <p className="modal-sub">Toma unos minutos. Tus archivos se leen en este dispositivo y nunca se suben.</p>
          <ol className="steps howto">
            <li>
              Abre <b>claude.ai</b> en el navegador, da clic en tu nombre (abajo a la izquierda) y ve a{' '}
              <b>Settings → Privacy</b>. En <b>Your data</b>, da clic en <b>Export data</b>.
            </li>
            <li>
              En <b>Conversations from</b> elige <b>Custom</b> y pon el periodo de tu Wrapped:
              <span className="dates">
                <span>
                  From <b>1/1/{YEAR}</b>
                </span>
                <span>
                  To <b>{to}</b> <span className="label">({toEs})</span>
                </span>
              </span>
              Las fechas van en formato mes/día/año. Luego da clic en <b>Export</b>.
            </li>
            <li>
              Te llega un correo para <b>autorizar la descarga</b>. Ábrelo y da clic para confirmar.
            </li>
            <li>
              Regresa a claude.ai y <b>repite los pasos 1 y 2</b> (mismo periodo, <b>Export</b>). Verás un aviso de que tus
              datos se están procesando.
            </li>
            <li>
              En unos minutos te llega otro correo: <b>“Your data is ready for download”</b>. Da clic en{' '}
              <b>Download data</b>: se descarga un archivo <b>.json</b>. No trae tus chats, solo los enlaces a tu export.
            </li>
            <li>
              <b>Suelta ese .json aquí.</b> Te damos el botón para bajar <b>conversations-000.zip</b> (se abre claude.ai con
              tu sesión). Suelta el ZIP aquí y listo.
            </li>
          </ol>
          <div className="modal-note">
            Los enlaces del correo vencen en <b>24 horas</b> y a veces solo sirven una vez. Si ya vencieron, repite desde el
            paso 1. ¿Usas la app de escritorio o el celular? El export se pide desde claude.ai en el navegador.
          </div>
        </div>
      </dialog>
    </>
  );
}
