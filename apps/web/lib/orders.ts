/**
 * Paid order → piece number, print PDF (Blob + Drive backup), order annotation and
 * GA purchase. Every step is idempotent: Shopify retries webhooks and may send the
 * same order more than once. Server only.
 */
import { get, put } from '@vercel/blob';
import { decodeAggregate, deriveStats, type Source } from '@cwrapped/core';
import { assignEdition, editionsConfigured, loadUnit, runOnce, savePurchase, saveUnit } from './editions';
import { isPurchaseRef, PURCHASE_REF_ATTR, type PurchasePiece } from './purchaseRef';
import { driveConfigured, uploadToDrive } from './drive';
import { gaServerConfigured, sendPurchase, type PurchaseItem } from './gaServer';
import { pdfFileName, PRODUCT_LABEL, PRODUCT_PREFIX, renderOrderPdf } from './pdf';
import { adminConfigured, annotateOrder, type EditionNote } from './shopifyAdmin';
import { EDITION_SIZE, padEdition } from './site';
import { SOURCES } from './sources';

type Attr = { name: string; value: string };

/** The fields we read from Shopify's orders/paid payload. */
export type PaidOrder = {
  id: number;
  admin_graphql_api_id: string;
  name: string;
  order_number?: number;
  currency: string;
  note_attributes?: Attr[];
  line_items: { id: number; quantity: number; price: string; properties?: Attr[] | null }[];
  shipping_address?: { name?: string | null } | null;
  billing_address?: { name?: string | null } | null;
  customer?: { first_name?: string | null; last_name?: string | null } | null;
};

/** Vercel logs: flow and ids only, never the buyer, the handle or the stats. */
export function log(evt: string, data: Record<string, string | number | boolean | null> = {}) {
  console.log(JSON.stringify({ evt, ...data }));
}

const prop = (attrs: Attr[] | null | undefined, name: string) => attrs?.find((a) => a.name === name)?.value ?? null;

function buyerName(o: PaidOrder): string {
  const fromCustomer = [o.customer?.first_name, o.customer?.last_name].filter(Boolean).join(' ');
  return o.shipping_address?.name || o.billing_address?.name || fromCustomer || 'Sin nombre';
}

// Blob auth: BLOB_READ_WRITE_TOKEN, or OIDC with BLOB_STORE_ID (on Vercel, or locally after `vercel env pull`).
const blobOn = () => !!process.env.BLOB_READ_WRITE_TOKEN || !!process.env.BLOB_STORE_ID;

/** One printed piece: a unit of a Wrapped line. */
async function processUnit(o: PaidOrder, orderNumber: string, payload: string, handle: string, unitKey: string): Promise<PurchasePiece | null> {
  let stats;
  try {
    stats = deriveStats(await decodeAggregate(payload));
  } catch {
    log('order_unit_invalid_payload', { order: o.id, unit: unitKey });
    return null;
  }
  const source = stats.source;
  const { edition, isNew } = await assignEdition(source, unitKey);
  if (isNew) log('edition_assigned', { order: o.id, source, edition });
  if (edition > EDITION_SIZE) log('edition_overflow', { order: o.id, source, edition });

  const fileName = pdfFileName(source, edition, orderNumber);
  await saveUnit(unitKey, { source, edition, fileName });
  const blobPath = `pedidos/${fileName}`;

  // 1. PDF → Vercel Blob (private).
  await runOnce('pdf', unitKey, async () => {
    const started = Date.now();
    const pdf = await renderOrderPdf({ stats, handle, edition, orderNumber, buyer: buyerName(o), productLabel: PRODUCT_LABEL[source], fileName });
    if (blobOn()) {
      await put(blobPath, Buffer.from(pdf), { access: 'private', contentType: 'application/pdf', addRandomSuffix: false, allowOverwrite: true });
      await saveUnit(unitKey, { blobPath });
    } else {
      log('blob_not_configured', { order: o.id });
    }
    log('pdf_created', { order: o.id, source, edition, ms: Date.now() - started });
  });

  // 2. Backup copy → Google Drive, from the Blob (a retry doesn't render again).
  if (driveConfigured() && blobOn()) {
    await runOnce('drive', unitKey, async () => {
      const file = await get(blobPath, { access: 'private', useCache: false });
      if (!file?.stream) throw new Error('El PDF no está en Blob');
      const bytes = new Uint8Array(await new Response(file.stream).arrayBuffer());
      const driveUrl = await uploadToDrive(fileName, bytes);
      await saveUnit(unitKey, { driveUrl });
      log('pdf_backed_up', { order: o.id, source, edition });
    });
  } else {
    log('drive_not_configured', { order: o.id });
  }

  return { source, edition };
}

/**
 * Handles one paid order. Orders without Wrapped lines (the rest of the store) are
 * ignored. Throws if a step fails, so the webhook answers with an error and Shopify retries.
 */
export async function processPaidOrder(o: PaidOrder): Promise<void> {
  const lines = o.line_items.filter((l) => prop(l.properties, '_wrapped'));
  if (!lines.length) {
    log('order_ignored', { order: o.id });
    return;
  }
  if (!editionsConfigured()) throw new Error('Redis no está configurado: no se pueden numerar las piezas.');
  const orderNumber = String(o.order_number ?? o.name.replace(/^#/, ''));
  const units: string[] = [];
  const pieces: PurchasePiece[] = [];
  const items: PurchaseItem[] = [];

  for (const line of lines) {
    const payload = prop(line.properties, '_wrapped')!;
    const handle = (prop(line.properties, 'Nombre en el empaque') ?? '').replace(/^@+/, '');
    let source: Source | null = null;
    for (let u = 0; u < Math.max(1, line.quantity); u++) {
      const unitKey = `${o.id}:${line.id}:${u}`;
      const piece = await processUnit(o, orderNumber, payload, handle, unitKey);
      if (piece) {
        units.push(unitKey);
        pieces.push(piece);
        source = piece.source;
      }
    }
    if (source) {
      items.push({
        item_id: PRODUCT_PREFIX[source] as 'cai' | 'cc',
        item_name: `${SOURCES[source].title} Wrapped 2026`,
        price: Number(line.price),
        quantity: line.quantity,
      });
    }
  }

  // 3. Thank-you: the buyer's browser asks for its reference and shows the piece numbers.
  const ref = prop(o.note_attributes, PURCHASE_REF_ATTR);
  if (isPurchaseRef(ref) && pieces.length) {
    await savePurchase(ref, pieces);
    log('purchase_ref_saved', { order: o.id, pieces: pieces.length });
  }

  // 4. Number and PDF locations on the Shopify order (safe to repeat).
  if (adminConfigured() && units.length) {
    const notes: EditionNote[] = [];
    for (const key of units) {
      const u = await loadUnit(key);
      if (!u.source || !u.edition || !u.fileName) continue;
      const n = padEdition(u.edition);
      notes.push({
        label: `${PRODUCT_LABEL[u.source]} ${n}/${EDITION_SIZE}`,
        tag: `${PRODUCT_PREFIX[u.source]}-${n}`,
        fileName: u.fileName,
        blobPath: u.blobPath ?? null,
        driveUrl: u.driveUrl ?? null,
      });
    }
    await annotateOrder(o.admin_graphql_api_id, notes);
    log('order_annotated', { order: o.id, pieces: notes.length });
  } else if (!adminConfigured()) {
    log('admin_not_configured', { order: o.id });
  }

  // 5. GA purchase, once per order.
  if (gaServerConfigured() && items.length) {
    await runOnce('purchase', String(o.id), async () => {
      await sendPurchase({
        clientId: prop(o.note_attributes, '_ga_cid'),
        transactionId: orderNumber,
        currency: o.currency,
        value: items.reduce((a, i) => a + i.price * i.quantity, 0),
        items,
      });
      log('purchase_sent', { order: o.id });
    });
  }
}
