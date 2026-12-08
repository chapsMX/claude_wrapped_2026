'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { trackPageView } from '@/lib/analytics';

// Last path sent, so React's double effect in development doesn't send it twice.
let lastPath = '';

/** Sends a page_view (without the URL hash) on load and on every route change. */
export function PageViews() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname === lastPath) return;
    lastPath = pathname;
    trackPageView();
  }, [pathname]);
  return null;
}
