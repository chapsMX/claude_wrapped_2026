'use client';
import { useLayoutEffect, useRef, useState } from 'react';

/**
 * Shows a fixed-size design scaled to the available width.
 * pullUp: design pixels to move it up over what's above it (e.g. tabs over a blank top band).
 * fitHeight: also keep it within this many screen pixels of height (e.g. to match a column beside it).
 * maxScale: largest scale allowed (default 1: never bigger than the design). className goes on the scaled box itself.
 */
export function Scaled({
  width,
  height,
  children,
  className,
  pullUp = 0,
  fitHeight,
  maxScale = 1,
}: {
  width: number;
  height: number;
  children: React.ReactNode;
  className?: string;
  pullUp?: number;
  fitHeight?: number;
  maxScale?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  // Size changes after the first one animate (e.g. when the column it matches gets shorter); the first doesn't.
  const [settled, setSettled] = useState(false);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const update = () => setScale(Math.min(maxScale, el.clientWidth / width, fitHeight ? fitHeight / height : Infinity));
    update();
    const raf = requestAnimationFrame(() => setSettled(true));
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [width, height, fitHeight, maxScale]);

  const ease = settled && fitHeight ? '0.25s ease' : undefined;

  return (
    <div ref={box} style={{ width: '100%', marginTop: pullUp ? -pullUp * scale : undefined }}>
      <div className={className} style={{ width: width * scale, height: height * scale, overflow: 'hidden', margin: '0 auto', transition: ease && `width ${ease}, height ${ease}` }}>
        <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: 'top left', transition: ease && `transform ${ease}` }}>{children}</div>
      </div>
    </div>
  );
}
