'use client';
import { Analytics, type BeforeSendEvent } from '@vercel/analytics/next';

/** Strips the URL fragment (the CLI's #d=) from everything sent to Vercel. */
function stripHash(event: BeforeSendEvent): BeforeSendEvent {
  const i = event.url.indexOf('#');
  return i === -1 ? event : { ...event, url: event.url.slice(0, i) };
}

/** Vercel Web Analytics: visitors and page views, plus the key events sent by track(). */
export function VercelAnalytics() {
  return <Analytics beforeSend={stripHash} />;
}
