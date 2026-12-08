import { BASE_URL, DESCRIPTION, SITE_NAME } from '@/lib/seo';

const data = {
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

export function JsonLd() {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}
