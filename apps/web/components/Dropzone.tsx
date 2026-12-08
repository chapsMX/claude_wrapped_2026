'use client';
import { useRef, useState, type ReactNode } from 'react';
import { collectDrop, fromFileList, type Picked } from '@/lib/inputs';

type Props = {
  onPick: (p: Picked[], method: 'drop' | 'picker') => void;
  title: string;
  hint: string;
  /** File types for the file picker (claude.ai). */
  accept?: string;
  /** Replaces the file picker on click (Claude Code opens a folder picker). */
  onBrowse?: () => void;
  children?: ReactNode;
};

/** Drop target that also opens a picker on click. Dropped folders are walked. */
export function Dropzone({ onPick, title, hint, accept, onBrowse, children }: Props) {
  const files = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const browse = () => (onBrowse ? onBrowse() : files.current?.click());

  return (
    <div
      role="button"
      tabIndex={0}
      className={`drop${over ? ' over' : ''}`}
      onClick={browse}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          browse();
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
        void collectDrop(e.dataTransfer).then((p) => p.length && onPick(p, 'drop'));
      }}
    >
      {!onBrowse && (
        <input
          ref={files}
          type="file"
          multiple
          accept={accept}
          onChange={(e) => {
            if (e.target.files?.length) onPick(fromFileList(e.target.files), 'picker');
            e.target.value = '';
          }}
        />
      )}
      <strong>{title}</strong>
      <span className="label">{hint}</span>
      {children}
    </div>
  );
}
