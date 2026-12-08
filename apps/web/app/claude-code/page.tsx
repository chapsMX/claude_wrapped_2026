import { Wrapped } from '@/components/Wrapped';
import { JsonLd } from '@/components/JsonLd';
import { CODE_DESCRIPTION, CODE_TITLE, pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata('/claude-code', CODE_TITLE, CODE_DESCRIPTION);

export default function Page() {
  return (
    <>
      <JsonLd />
      <Wrapped source="claude-code" />
    </>
  );
}
