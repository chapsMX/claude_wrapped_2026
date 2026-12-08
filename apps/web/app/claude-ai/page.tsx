import { Wrapped } from '@/components/Wrapped';
import { JsonLd } from '@/components/JsonLd';
import { getEdition } from '@/lib/shopify';
import { LONG_DESCRIPTION, pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata('/claude-ai', null, LONG_DESCRIPTION);

// Price and stock from Shopify, refreshed every minute.
export const revalidate = 60;

export default async function Page() {
  const edition = await getEdition('claude-ai');
  return (
    <>
      <JsonLd />
      <Wrapped source="claude-ai" edition={edition} />
    </>
  );
}
