/**
 * Minimal Markdown → React for the legal pages (content/legal/*.md): headings, paragraphs,
 * bullet and numbered lists, tables, quotes, **bold**, *italics*, `code` and [links](/x).
 * Server only; the texts are ours, so no HTML passthrough.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';

const INLINE = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;

function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{inline(part.slice(2, -2))}</strong>;
    if (part.startsWith('`') && part.endsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>;
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link) {
      const [, label, href] = link;
      return href!.startsWith('/') ? (
        <Link key={i} href={href!}>
          {label}
        </Link>
      ) : (
        <a key={i} href={href} target="_blank" rel="noopener noreferrer">
          {label}
        </a>
      );
    }
    if (part.length > 2 && part.startsWith('*') && part.endsWith('*')) return <em key={i}>{part.slice(1, -1)}</em>;
    return part;
  });
}

const cells = (row: string) =>
  row
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.trim());

/** Renders the document. The first `# ` heading is returned apart, as the page title. */
export function renderMarkdown(md: string): { title: string; body: ReactNode[] } {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const body: ReactNode[] = [];
  let title = '';
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    const key = body.length;
    if (!line.trim()) {
      i++;
    } else if (line.startsWith('# ')) {
      title = line.slice(2).trim();
      i++;
    } else if (line.startsWith('## ')) {
      body.push(<h2 key={key}>{inline(line.slice(3).trim())}</h2>);
      i++;
    } else if (line.startsWith('|')) {
      const rows: string[] = [];
      while (i < lines.length && lines[i]!.startsWith('|')) rows.push(lines[i++]!);
      const [head, , ...rest] = rows;
      body.push(
        <div key={key} className="legal-table">
          <table>
            <thead>
              <tr>
                {cells(head!).map((c, j) => (
                  <th key={j}>{inline(c)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rest.map((r, k) => (
                <tr key={k}>
                  {cells(r).map((c, j) => (
                    <td key={j}>{inline(c)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
    } else if (/^- /.test(line) || /^\d+\. /.test(line)) {
      const ordered = /^\d+\. /.test(line);
      const items: string[] = [];
      const re = ordered ? /^\d+\. / : /^- /;
      while (i < lines.length && re.test(lines[i]!)) items.push(lines[i++]!.replace(re, ''));
      const lis = items.map((t, k) => <li key={k}>{inline(t)}</li>);
      body.push(ordered ? <ol key={key}>{lis}</ol> : <ul key={key}>{lis}</ul>);
    } else if (line.startsWith('> ')) {
      const quote: string[] = [];
      while (i < lines.length && lines[i]!.startsWith('> ')) quote.push(lines[i++]!.slice(2));
      body.push(<blockquote key={key}>{inline(quote.join(' '))}</blockquote>);
    } else {
      const para: string[] = [];
      while (i < lines.length && lines[i]!.trim() && !/^(#|\||- |\d+\. |> )/.test(lines[i]!)) para.push(lines[i++]!.trim());
      body.push(<p key={key}>{inline(para.join(' '))}</p>);
    }
  }
  return { title, body };
}
