import { LegalPage } from '@/components/LegalPage';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata(
  '/terminos',
  'Términos y condiciones',
  'Condiciones de uso del Wrapped gratuito y de compra de la figura impresa: edición limitada, envíos en México, cancelaciones y garantía.',
);

export default function Page() {
  return <LegalPage doc="terminos-y-condiciones" />;
}
