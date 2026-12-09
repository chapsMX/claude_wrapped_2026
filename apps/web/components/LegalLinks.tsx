import Link from 'next/link';

/** Links to both legal pages, for footers. */
export function LegalLinks() {
  return (
    <span className="legal-links">
      <Link href="/terminos">Términos y condiciones</Link>
      <Link href="/privacidad">Aviso de privacidad</Link>
    </span>
  );
}
