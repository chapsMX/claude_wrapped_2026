import { getFontEmbedCSS, toBlob } from 'html-to-image';

let fontCSS: Promise<string> | null = null;

export async function render(node: HTMLElement, width: number, height: number): Promise<Blob> {
  await document.fonts.ready;
  fontCSS ??= getFontEmbedCSS(node);
  const opts = {
    width,
    height,
    canvasWidth: width,
    canvasHeight: height,
    pixelRatio: 1,
    cacheBust: false,
    fontEmbedCSS: await fontCSS,
  };
  // First pass warms up font/image decoding in Safari; the second is the real one.
  await toBlob(node, opts);
  const blob = await toBlob(node, opts);
  if (!blob) throw new Error('No se pudo generar la imagen.');
  return blob;
}

export async function downloadPng(node: HTMLElement, width: number, height: number, filename: string) {
  const blob = await render(node, width, height);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const canCopyImage = () =>
  typeof window !== 'undefined' && 'ClipboardItem' in window && !!navigator.clipboard?.write;

export async function copyPng(node: HTMLElement, width: number, height: number) {
  // Pass the promise straight to ClipboardItem so Safari keeps the user gesture.
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': render(node, width, height) })]);
}
