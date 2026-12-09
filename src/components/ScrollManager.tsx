import { useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router';

const STORAGE_KEY = 'armora-scroll';

// Scroll position per history entry; kept across reloads for this tab.
const positions = new Map<string, number>(readStored());

function readStored(): [string, number][] {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '[]');
  } catch {
    return [];
  }
}

function targetFor(hash: string) {
  try {
    return hash
      ? document.getElementById(decodeURIComponent(hash.slice(1)))
      : null;
  } catch {
    return null;
  }
}

const reduceMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Identity of the current history entry. Router entries have a key; the
 * entry a visit started on has none, so it gets a `scrollKey` of its own.
 * Native `<a href="#…">` entries (only inside dialogs now) have neither.
 */
function entryId(routerKey: string): string | null {
  if (routerKey !== 'default') return routerKey;
  const state: unknown = history.state;
  return state &&
    typeof state === 'object' &&
    'scrollKey' in state &&
    typeof state.scrollKey === 'string'
    ? state.scrollKey
    : null;
}

/**
 * Back/forward returns to where you were on that page; a new page starts at
 * the top; /#section (e.g. from the shop) opens at that section. Same-page
 * `<a href="#…">` links go through the router so every entry can be
 * restored. Navigations that already scrolled pass `state: { scrolled: true }`.
 */
export function ScrollManager() {
  const { key, pathname, hash, state } = useLocation();
  const navigationType = useNavigationType();
  const navigate = useNavigate();
  const currentEntry = useRef<string | null>(null);
  const previousPath = useRef<string | null>(null);

  useLayoutEffect(() => {
    // The browser's own restoration runs before the previous page re-renders.
    history.scrollRestoration = 'manual';
    const current: unknown = history.state;
    const base = current && typeof current === 'object' ? current : {};
    if (!('key' in base) && !('scrollKey' in base))
      history.replaceState(
        { ...base, scrollKey: Math.random().toString(36).slice(2, 10) },
        '',
      );

    const onScroll = () => {
      if (currentEntry.current)
        positions.set(currentEntry.current, window.scrollY);
    };
    const onPageHide = () => {
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...positions]));
      } catch {
        // Storage blocked or full: a reload starts at the top.
      }
    };
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const link =
        event.target instanceof Element
          ? event.target.closest('a[href^="#"]')
          : null;
      // Dialog links close the dialog first; their focus handling scrolls.
      if (
        !(link instanceof HTMLAnchorElement) ||
        link.closest('[role="dialog"]')
      )
        return;
      const target = targetFor(link.hash);
      if (!target) return;
      event.preventDefault();
      if (window.location.hash !== link.hash)
        void navigate(
          {
            pathname: window.location.pathname,
            search: window.location.search,
            hash: link.hash,
          },
          { state: { scrolled: true } },
        );
      if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
      target.focus({ preventScroll: true });
      target.scrollIntoView({
        behavior: reduceMotion() ? 'instant' : 'smooth',
        block: 'start',
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('click', onClick);
      history.scrollRestoration = 'auto';
    };
  }, [navigate]);

  // Layout effect: position the new page before it is painted (and before
  // the view transition captures it).
  useLayoutEffect(() => {
    const entry = entryId(key);
    currentEntry.current = entry;
    const samePage = previousPath.current === pathname;
    previousPath.current = pathname;
    const isPop = navigationType === 'POP';
    const alreadyScrolled =
      !isPop &&
      typeof state === 'object' &&
      state !== null &&
      'scrolled' in state;
    if (alreadyScrolled) return;

    const saved = isPop && entry ? positions.get(entry) : undefined;
    if (saved !== undefined) {
      window.scrollTo({ top: saved, behavior: 'instant' });
      return;
    }
    const target = targetFor(hash);
    if (target) {
      // Glide within the page; land directly when arriving from another page.
      target.scrollIntoView({
        behavior: samePage && !reduceMotion() ? 'smooth' : 'instant',
        block: 'start',
      });
      return;
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    // Every location change comes with a new key, so this runs once per entry.
  }, [key, pathname, hash, state, navigationType]);

  return null;
}
