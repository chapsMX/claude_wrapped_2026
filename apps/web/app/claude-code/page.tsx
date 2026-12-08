import { Wrapped } from '@/components/Wrapped';
import { JsonLd } from '@/components/JsonLd';
import { getEdition } from '@/lib/shopify';
import { CODE_DESCRIPTION, CODE_TITLE, pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata('/claude-code', CODE_TITLE, CODE_DESCRIPTION);

// Price and stock from Shopify, refreshed every minute.
export const revalidate = 60;

export default async function Page() {
  const edition = await getEdition('claude-code');
  return (
    <>
      <JsonLd />
      <Wrapped source="claude-code" edition={edition} />
    </>
  );
}
