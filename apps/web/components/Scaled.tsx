'use client';
import { useLayoutEffect, useRef, useState } from 'react';

/** Shows a fixed-size design scaled down to the available width. */
/** pullUp: design pixels to move it up over what's above it (e.g. tabs over a blank top band). */
export function Scaled({
  width,
  height,
  children,
  className,
  pullUp = 0,
}: {
  width: number;
  height: number;
  children: React.ReactNode;
  className?: string;
  pullUp?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const update = () => setScale(Math.min(1, el.clientWidth / width));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  return (
    <div ref={box} className={className} style={{ width: '100%', marginTop: pullUp ? -pullUp * scale : undefined }}>
      <div style={{ width: width * scale, height: height * scale, overflow: 'hidden', margin: '0 auto' }}>
        <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: 'top left' }}>{children}</div>
      </div>
    </div>
  );
}
