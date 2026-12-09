import { LegalPage } from '@/components/LegalPage';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata(
  '/privacidad',
  'Aviso de privacidad',
  'Qué datos tratamos y para qué. Tus chats y tu código nunca salen de tu dispositivo; las estadísticas solo nos llegan si compras la figura.',
);

export default function Page() {
  return <LegalPage doc="aviso-de-privacidad" />;
}
