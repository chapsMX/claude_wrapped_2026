'use client';
import { useEffect, useRef, useState } from 'react';
import { collectDrop, fromFileList, type Picked } from '@/lib/inputs';

/**
 * One upload zone for everything: the claude.ai ZIP, the export email's JSON,
 * and the Claude Code folder (dragged in, or picked with the folder button).
 */
export function Dropzone({ onPick, compact = false }: { onPick: (p: Picked[]) => void; compact?: boolean }) {
  const files = useRef<HTMLInputElement>(null);
  const folder = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  useEffect(() => {
    // Not in React's typings; supported by Chrome, Edge, Safari and Firefox.
    folder.current?.setAttribute('webkitdirectory', '');
  }, []);

  return (
    <div
      role="button"
      tabIndex={0}
      className={`drop${over ? ' over' : ''}`}
      style={compact ? { minHeight: 120 } : undefined}
      onClick={() => files.current?.click()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          files.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        void collectDrop(e.dataTransfer).then((p) => p.length && onPick(p));
      }}
    >
      <input
        ref={files}
        type="file"
        multiple
        accept=".zip,.dms,.json,.jsonl,application/zip,application/json"
        onChange={(e) => {
          if (e.target.files?.length) onPick(fromFileList(e.target.files));
          e.target.value = '';
        }}
      />
      <input
        ref={folder}
        type="file"
        onChange={(e) => {
          if (e.target.files?.length) onPick(fromFileList(e.target.files));
          e.target.value = '';
        }}
      />
      <strong>Suelta aquí tu conversations-000.zip</strong>
      <span className="label">
        también el JSON del correo o tu carpeta de Claude Code · se procesa en tu navegador
      </span>
      <button
        type="button"
        className="btn ghost small"
        style={{ marginTop: 8 }}
        onClick={(e) => {
          e.stopPropagation();
          folder.current?.click();
        }}
      >
        Elegir carpeta de Claude Code
      </button>
    </div>
  );
}
