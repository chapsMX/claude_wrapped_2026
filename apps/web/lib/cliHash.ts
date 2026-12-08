/**
 * The CLI opens the site with its stats in the URL fragment (#d=…). That fragment
 * must never reach analytics, so an inline script takes it out of the URL before
 * GA loads and keeps it in memory for the page to read once.
 */
const KEY = '__cwHash';

export const HASH_STASH_SCRIPT = `(function(){try{var h=location.hash;if(h&&new URLSearchParams(h.slice(1)).get('d')){window.${KEY}=h;history.replaceState(history.state,'',location.pathname+location.search);}}catch(e){}})();`;

/** The CLI fragment for this page load (read once), or the current hash. */
export function takeCliHash(): string {
  const w = window as unknown as Record<string, string | undefined>;
  const stashed = w[KEY];
  if (stashed) {
    delete w[KEY];
    return stashed;
  }
  return window.location.hash;
}

/** For a #d= that arrives on an already-open page: take it out of the URL right away and keep it for takeCliHash(). */
export function stashCurrentHash(): boolean {
  const h = window.location.hash;
  if (!h || !new URLSearchParams(h.slice(1)).get('d')) return false;
  (window as unknown as Record<string, string>)[KEY] = h;
  history.replaceState(history.state, '', window.location.pathname + window.location.search);
  return true;
}
