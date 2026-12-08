import type { Source } from '@cwrapped/core';

/**
 * Analytics events, pushed to GTM's dataLayer (GA4 is configured inside GTM).
 *
 * Privacy rule: no event carries Wrapped data. No numbers (chats, hours, tokens,
 * streak…), no archetype, no handle, no file names, no free text, never the #d=
 * fragment. Only the categorical flow parameters typed below.
 */

export const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID || '';

export type SourceParam = 'claude_ai' | 'claude_code';

export const sourceParam = (s: Source): SourceParam => (s === 'claude-ai' ? 'claude_ai' : 'claude_code');

export type RejectReason =
  | 'wrong_file'
  | 'no_2026_data'
  | 'parse_error'
  | 'too_large'
  | 'no_logs_found'
  | 'invalid_payload';

type CardFormatParam = 'x' | 'story';

type EcommerceItem = {
  item_id: 'cai' | 'cc';
  item_name: string;
  price: number;
  quantity: 1;
};

type Ecommerce = { currency: 'MXN'; value: number; items: EcommerceItem[] };

export type EventParams = {
  // Landing
  tab_selected: { source: SourceParam };
  instructions_opened: { source: SourceParam };
  cli_command_copied: Record<string, never>;
  // Loading data
  file_selected: { source: 'claude_ai'; method: 'drop' | 'picker'; file_type: 'zip' | 'json' };
  folder_selected: { source: 'claude_code'; method: 'directory_picker' | 'webkitdirectory' | 'drop' };
  cli_payload_loaded: { source: SourceParam };
  data_rejected: { source: SourceParam; reason: RejectReason };
  // Wrapped
  wrapped_generated: { source: SourceParam; entry: 'zip' | 'folder' | 'cli' };
  handle_entered: { source: SourceParam };
  card_format_selected: { source: SourceParam; format: CardFormatParam };
  card_downloaded: { source: SourceParam; format: CardFormatParam };
  card_copied: { source: SourceParam; format: CardFormatParam };
  packaging_preview_viewed: { source: SourceParam };
  // Sale (GA4 recommended ecommerce events)
  begin_checkout: Ecommerce;
  /** Not sent from this site: payment happens in Shopify's checkout (step 6). Type only. */
  purchase: Ecommerce & { transaction_id: string };
};

export type EventName = keyof EventParams;

const ECOMMERCE = new Set<EventName>(['begin_checkout', 'purchase']);

type Args<E extends EventName> = EventParams[E] extends Record<string, never> ? [] : [params: EventParams[E]];

/** The only way to send an analytics event. Safe during SSR. */
export function track<E extends EventName>(event: E, ...args: Args<E>): void {
  if (typeof window === 'undefined') return;
  const params = (args[0] ?? {}) as Record<string, unknown>;
  if (!GTM_ID) {
    console.debug('[analytics]', event, params);
    return;
  }
  const w = window as unknown as { dataLayer?: unknown[] };
  w.dataLayer = w.dataLayer || [];
  if (ECOMMERCE.has(event)) {
    // GTM's "Send Ecommerce data" reads the `ecommerce` key; clear the previous one first.
    w.dataLayer.push({ ecommerce: null });
    w.dataLayer.push({ event, ecommerce: params });
  } else {
    w.dataLayer.push({ event, ...params });
  }
}

/** Fires an event only once per browser session (e.g. handle_entered). */
export function trackOncePerSession<E extends EventName>(key: string, event: E, ...args: Args<E>): void {
  if (typeof window === 'undefined') return;
  const k = `cwrapped:ga:${key}`;
  try {
    if (sessionStorage.getItem(k)) return;
    sessionStorage.setItem(k, '1');
  } catch {
    // Storage blocked: fall through and send it anyway.
  }
  track(event, ...args);
}
