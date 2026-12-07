import { Wrapped } from '@/components/Wrapped';
import { BASE_URL, DESCRIPTION, SITE_NAME } from '@/lib/seo';

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: SITE_NAME,
  description: DESCRIPTION,
  url: `${BASE_URL}/`,
  applicationCategory: 'LifestyleApplication',
  operatingSystem: 'Web',
  inLanguage: 'es-MX',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'MXN' },
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <Wrapped />
    </>
  );
}
