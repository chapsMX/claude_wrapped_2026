import { Wrapped } from '@/components/Wrapped';
import { JsonLd } from '@/components/JsonLd';
import { LONG_DESCRIPTION, pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata('/claude-ai', null, LONG_DESCRIPTION);

export default function Page() {
  return (
    <>
      <JsonLd />
      <Wrapped source="claude-ai" />
    </>
  );
}
