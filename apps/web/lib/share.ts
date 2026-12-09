import type { Source, WrappedStats } from '@cwrapped/core';
import { fmtCompact, fmtHours, fmtInt } from './format';
import { SITE_URL } from './site';
import { SOURCES } from './sources';

export type Network = 'x' | 'facebook' | 'linkedin' | 'whatsapp';

/** Name in the post text. Not "claude.ai": X turns it into a link and previews that site instead of ours. */
const SHARE_NAME: Record<Source, string> = { 'claude-ai': 'Claude', 'claude-code': 'Claude Code' };

/** Landing of the same Wrapped, tagged so GA attributes the visit to the network. */
export function shareUrl(stats: WrappedStats, network: Network | 'native'): string {
  const q = new URLSearchParams({ utm_source: network, utm_medium: 'social', utm_campaign: 'wrapped_share' });
  return `${SITE_URL}${SOURCES[stats.source].path}?${q}`;
}

/** Post text: three key numbers, all from deriveStats(), then the invitation (the link goes right after it). The handle and the file never go in. */
export function shareText(stats: WrappedStats): string {
  const third =
    stats.source === 'claude-code'
      ? `${fmtCompact(stats.codeLines)} líneas de código`
      : `${fmtCompact(stats.words.total)} palabras`;
  return `Mis números de ${SHARE_NAME[stats.source]} en el ${stats.year}: Claude trabajó ${fmtHours(stats.workHours)} por mí, ${third} y ${fmtInt(stats.activeDays)} días activo. Consigue los tuyos en:`;
}

/** Share links. Facebook and LinkedIn only take the URL; they show its preview. */
export function networkUrl(stats: WrappedStats, network: Network): string {
  const url = shareUrl(stats, network);
  const text = shareText(stats);
  switch (network) {
    case 'x':
      return `https://x.com/intent/post?${new URLSearchParams({ text, url })}`;
    case 'facebook':
      return `https://www.facebook.com/sharer/sharer.php?${new URLSearchParams({ u: url })}`;
    case 'linkedin':
      return `https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({ url })}`;
    case 'whatsapp':
      return `https://api.whatsapp.com/send/?${new URLSearchParams({ text: `${text} ${url}`, type: 'custom_url', app_absent: '0' })}`;
  }
}

/** Phones and tablets: the share sheet can attach the image to any app. */
export function canShareImage(file: File): boolean {
  if (typeof navigator === 'undefined' || !navigator.canShare) return false;
  if (!window.matchMedia('(pointer: coarse)').matches) return false;
  return navigator.canShare({ files: [file] });
}
