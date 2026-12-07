'use client';
import { useRef, useState } from 'react';

export function Dropzone({ onFile, compact = false }: { onFile: (f: File) => void; compact?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  return (
    <label
      className={`drop${over ? ' over' : ''}`}
      style={compact ? { minHeight: 110 } : undefined}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const f = e.dataTransfer.files[0];
        if (f) onFile(f);
      }}
    >
      <input
        ref={input}
        type="file"
        accept=".zip,.dms,.json,application/zip,application/json"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = '';
        }}
      />
      <strong>Suelta aquí conversations-000.zip</strong>
      <span className="label">o haz clic para elegirlo · se procesa en tu navegador</span>
    </label>
  );
}
