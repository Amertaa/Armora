import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

/**
 * New page: start at the top. URL with a #section (e.g. /#collection from the
 * shop): scroll to it once the page has rendered. Navigations that already
 * scrolled themselves pass `state: { scrolled: true }`.
 */
export function ScrollManager() {
  const { pathname, hash, state } = useLocation();
  const alreadyScrolled =
    typeof state === 'object' && state !== null && 'scrolled' in state;
  const firstRun = useRef(true);

  useEffect(() => {
    const isFirst = firstRun.current;
    firstRun.current = false;
    // On first load without a #section, keep the browser's scroll restoration.
    if (alreadyScrolled || (isFirst && !hash)) return;
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const target = hash
      ? document.getElementById(decodeURIComponent(hash.slice(1)))
      : null;
    if (target)
      target.scrollIntoView({
        behavior: reduceMotion ? 'instant' : 'smooth',
        block: 'start',
      });
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash, alreadyScrolled]);

  return null;
}
