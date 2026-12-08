/**
 * Shopify Admin API and webhook verification. Server only.
 * The Admin API only answers on the store's .myshopify.com domain (SHOPIFY_ADMIN_DOMAIN).
 * Auth: a Dev Dashboard app with the client credentials grant (SHOPIFY_ADMIN_CLIENT_ID +
 * SHOPIFY_ADMIN_CLIENT_SECRET, 24 h tokens), or a fixed SHOPIFY_ADMIN_ACCESS_TOKEN.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';

const API_VERSION = '2026-10';

/**
 * Checks X-Shopify-Hmac-Sha256: base64 HMAC-SHA256 of the raw body. Webhooks the app
 * subscribes to are signed with its client secret; the ones made in the store admin
 * (Settings → Notifications → Webhooks) with the key shown there (SHOPIFY_WEBHOOK_SECRET).
 */
export function verifyWebhook(rawBody: string, hmacHeader: string | null): boolean {
  if (!hmacHeader) return false;
  const given = Buffer.from(hmacHeader, 'base64');
  const secrets = [process.env.SHOPIFY_WEBHOOK_SECRET, process.env.SHOPIFY_ADMIN_CLIENT_SECRET].filter(
    (x): x is string => !!x,
  );
  return secrets.some((secret) => {
    const expected = createHmac('sha256', secret).update(rawBody, 'utf8').digest();
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}

function adminConfig() {
  const domain = (process.env.SHOPIFY_ADMIN_DOMAIN || '').replace(/^https?:\/\//, '').replace(/\/+$/, '');
  const clientId = process.env.SHOPIFY_ADMIN_CLIENT_ID || '';
  const clientSecret = process.env.SHOPIFY_ADMIN_CLIENT_SECRET || '';
  const token = process.env.SHOPIFY_ADMIN_ACCESS_TOKEN || '';
  if (!domain || !(token || (clientId && clientSecret))) return null;
  return { domain, clientId, clientSecret, token };
}

export const adminConfigured = () => adminConfig() !== null;

let cached: { token: string; expiresAt: number } | null = null;

/** Admin token: the fixed one, or a client-credentials token kept until 5 min before it expires. */
async function accessToken(cfg: NonNullable<ReturnType<typeof adminConfig>>, fresh = false): Promise<string> {
  if (cfg.token) return cfg.token;
  if (!fresh && cached && cached.expiresAt > Date.now()) return cached.token;
  const res = await fetch(`https://${cfg.domain}/admin/oauth/access_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: cfg.clientId, client_secret: cfg.clientSecret }),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Shopify no dio token de Admin API (${res.status})`);
  const body = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!body.access_token) throw new Error('Shopify no devolvió access_token');
  cached = { token: body.access_token, expiresAt: Date.now() + ((body.expires_in ?? 86399) - 300) * 1000 };
  return cached.token;
}

async function admin<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const cfg = adminConfig();
  if (!cfg) throw new Error('Admin API no configurada (SHOPIFY_ADMIN_DOMAIN + SHOPIFY_ADMIN_CLIENT_ID / SHOPIFY_ADMIN_CLIENT_SECRET).');
  const call = async (token: string) =>
    fetch(`https://${cfg.domain}/admin/api/${API_VERSION}/graphql.json`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': token },
      body: JSON.stringify({ query, variables }),
      cache: 'no-store',
    });
  let res = await call(await accessToken(cfg));
  // A revoked or expired client-credentials token: get a new one and retry once.
  if (res.status === 401 && !cfg.token) res = await call(await accessToken(cfg, true));
  if (!res.ok) throw new Error(`Admin API respondió ${res.status}`);
  const body = (await res.json()) as { data?: T; errors?: { message: string }[] };
  if (body.errors?.length) throw new Error(`Admin API: ${body.errors.map((e) => e.message).join('; ')}`);
  if (!body.data) throw new Error('Admin API no devolvió datos');
  return body.data;
}

export type EditionNote = {
  /** e.g. "CLAUDE.AI 0042/750" */
  label: string;
  tag: string;
  fileName: string;
  blobPath: string | null;
  driveUrl: string | null;
};

/** Writes the piece number(s) and PDF locations on the order (metafields + tags), visible in the admin. */
export async function annotateOrder(orderGid: string, notes: EditionNote[]): Promise<void> {
  const value = (pick: (n: EditionNote) => string | null) => notes.map(pick).filter(Boolean).join('\n');
  const metafields = [
    { key: 'edition', type: 'multi_line_text_field', value: value((n) => n.label) },
    { key: 'pdf_files', type: 'multi_line_text_field', value: value((n) => n.fileName) },
    { key: 'pdf_blob', type: 'multi_line_text_field', value: value((n) => n.blobPath) },
    { key: 'pdf_drive', type: 'multi_line_text_field', value: value((n) => n.driveUrl) },
  ]
    .filter((m) => m.value)
    .map((m) => ({ ...m, ownerId: orderGid, namespace: 'claude_wrapped' }));

  const data = await admin<{
    metafieldsSet: { userErrors: { message: string }[] };
    tagsAdd: { userErrors: { message: string }[] };
  }>(
    `mutation Annotate($metafields: [MetafieldsSetInput!]!, $id: ID!, $tags: [String!]!) {
      metafieldsSet(metafields: $metafields) { userErrors { message } }
      tagsAdd(id: $id, tags: $tags) { userErrors { message } }
    }`,
    { metafields, id: orderGid, tags: ['claude-wrapped', ...notes.map((n) => n.tag)] },
  );
  const errors = [...data.metafieldsSet.userErrors, ...data.tagsAdd.userErrors];
  if (errors.length) throw new Error(`annotateOrder: ${errors.map((e) => e.message).join('; ')}`);
}
