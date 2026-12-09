import { editionsConfigured, loadPurchase } from '@/lib/editions';
import { isPurchaseRef } from '@/lib/purchaseRef';

export const dynamic = 'force-dynamic';

/**
 * GET /api/purchase?ref=<purchase reference>: the piece numbers of that order once it's
 * paid, `pieces: null` before. The reference is random and only the buyer's browser has it.
 */
export async function GET(req: Request) {
  const ref = new URL(req.url).searchParams.get('ref');
  if (!isPurchaseRef(ref)) return Response.json({ error: 'Referencia inválida.' }, { status: 400 });
  if (!editionsConfigured()) return Response.json({ pieces: null }, { headers: { 'Cache-Control': 'no-store' } });
  try {
    const pieces = await loadPurchase(ref);
    return Response.json({ pieces }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'No pudimos revisar tu pedido.' }, { status: 502 });
  }
}
