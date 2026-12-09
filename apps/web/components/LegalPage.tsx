import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import Link from 'next/link';
import { renderMarkdown } from '@/lib/markdown';
import { SITE_HOST, YEAR } from '@/lib/site';
import { ClaudeMark } from './ClaudeMark';
import { LegalLinks } from './LegalLinks';

export type LegalDoc = 'aviso-de-privacidad' | 'terminos-y-condiciones';

/** A legal page, rendered at build time from content/legal/<doc>.md. */
export function LegalPage({ doc }: { doc: LegalDoc }) {
  const md = readFileSync(join(process.cwd(), 'content/legal', `${doc}.md`), 'utf8');
  const { title, body } = renderMarkdown(md);
  return (
    <main className="page legal-page">
      <header className="topbar">
        <Link href="/claude-ai" className="brand">
          <ClaudeMark className="topbar-mark" />
          CLAUDE WRAPPED // {YEAR}
        </Link>
        <span>{SITE_HOST}</span>
      </header>
      <article className="legal">
        <h1>{title}</h1>
        {body}
      </article>
      <footer className="footer">
        <span>Hecho en México · No afiliado a Anthropic</span>
        <LegalLinks />
      </footer>
    </main>
  );
}
