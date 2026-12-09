import type { Source } from '@cwrapped/core';
import { track as vercelTrack } from '@vercel/analytics';

/**
 * Analytics: GA4 directly with gtag.js (no Tag Manager).
 *
 * Privacy rule: no event carries Wrapped data. No numbers (chats, hours, tokens,
 * streak…), no archetype, no handle, no file names, no free text, never the #d=
 * fragment. Only the categorical flow parameters typed below. Page views are sent
 * by our code (send_page_view: false) with page_location stripped of its hash.
 *
 * The key events also go to Vercel Web Analytics as custom events (same params,
 * flattened: Vercel only takes strings and numbers, no lists).
 */

export const GA_ID = process.env.NEXT_PUBLIC_GA_ID || '';
const GA_DEBUG = process.env.NEXT_PUBLIC_GA_DEBUG === '1';

/** gtag's standard bootstrap. Idempotent: the layout's inline script and track() can both call it. */
export const GA_INIT_SCRIPT = GA_ID
  ? `if(!window.__cwGa){window.__cwGa=1;window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments);};gtag('js',new Date());gtag('config',${JSON.stringify(GA_ID)},{send_page_view:false});}`
  : '';

type Gtag = (...args: unknown[]) => void;
type GaWindow = Window & { __cwGa?: number; dataLayer?: unknown[]; gtag?: Gtag };

/** Sets up the gtag queue if gtag.js hasn't yet; calls made now are sent once it loads. */
function gtag(): Gtag | null {
  if (typeof window === 'undefined' || !GA_ID) return null;
  const w = window as GaWindow;
  if (!w.__cwGa) {
    w.__cwGa = 1;
    w.dataLayer = w.dataLayer || [];
    // gtag.js reads `arguments` objects from the queue, not arrays.
    w.gtag = function () {
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer!.push(arguments);
    };
    w.gtag('js', new Date());
    w.gtag('config', GA_ID, { send_page_view: false });
  }
  return w.gtag ?? null;
}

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
  /** "Saltar" or Esc on the analysis terminal. Category only, never a number. */
  loader_skipped: { source: SourceParam };
  handle_entered: { source: SourceParam };
  card_format_selected: { source: SourceParam; format: CardFormatParam };
  card_downloaded: { source: SourceParam; format: CardFormatParam };
  card_copied: { source: SourceParam; format: CardFormatParam };
  /** native: phone share sheet with the image attached; the others: that network's share link. */
  card_shared: { source: SourceParam; network: 'native' | 'x' | 'facebook' | 'linkedin' | 'whatsapp' };
  packaging_preview_viewed: { source: SourceParam };
  product_photo_opened: { source: SourceParam; photo: 'empaque' | 'ficha' | 'librero' | 'pared' };
  // Sale (GA4 recommended ecommerce events, gtag format: top-level params)
  begin_checkout: Ecommerce;
  /** Not sent from this site: payment happens in Shopify's checkout (step 6). Type only. */
  purchase: Ecommerce & { transaction_id: string };
};

export type EventName = keyof EventParams;

type Args<E extends EventName> = EventParams[E] extends Record<string, never> ? [] : [params: EventParams[E]];

function send(event: string, params: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;
  const g = gtag();
  if (!g) {
    console.debug('[analytics]', event, params);
    return;
  }
  g('event', event, GA_DEBUG ? { ...params, debug_mode: true } : params);
}

/** Events also sent to Vercel (custom events count toward its quota, so only these). */
const VERCEL_EVENTS = new Set<EventName>(['wrapped_generated', 'data_rejected', 'card_downloaded', 'card_shared', 'begin_checkout']);

function toVercel(event: EventName, params: Record<string, unknown>): void {
  if (!VERCEL_EVENTS.has(event)) return;
  const flat: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(params)) {
    if (typeof v === 'string' || typeof v === 'number') flat[k] = v;
  }
  // begin_checkout: keep which figure it was, without the items list.
  const items = params.items as { item_id?: string }[] | undefined;
  if (items?.[0]?.item_id) flat.item_id = items[0].item_id;
  vercelTrack(event, flat);
}

/** The only way to send an analytics event. Safe during SSR. */
export function track<E extends EventName>(event: E, ...args: Args<E>): void {
  if (typeof window === 'undefined') return;
  const params = (args[0] ?? {}) as Record<string, unknown>;
  send(event, params);
  toVercel(event, params);
}

/**
 * GA's anonymous client id for this browser, so the server-side `purchase` joins
 * the same visit. Null without GA or if it doesn't answer quickly.
 */
export function getGaClientId(): Promise<string | null> {
  const g = gtag();
  if (!g) return Promise.resolve(null);
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), 800);
    g('get', GA_ID, 'client_id', (id: unknown) => {
      clearTimeout(timer);
      resolve(typeof id === 'string' ? id : null);
    });
  });
}

/** page_view without the URL fragment (the CLI's #d= never reaches Google). */
export function trackPageView(): void {
  if (typeof window === 'undefined') return;
  const { origin, pathname, search } = window.location;
  send('page_view', { page_location: origin + pathname + search, page_title: document.title });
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
