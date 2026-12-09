import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
} from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import {
  Menu,
  X,
  ArrowUpRight,
  ShoppingBag,
  Store,
  UserRound,
  LayoutDashboard,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetTitle,
  SheetClose,
} from '@/components/ui/sheet';
import { Brand } from './Brand';
import { LanguageSwitch } from './LanguageSwitch';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { fill, useCopy } from '../hooks/useCopy';
const MOBILE_NAV_QUERY = '(max-width: 1000px)';
function subscribeToMobileViewport(notify: () => void) {
  const query = window.matchMedia(MOBILE_NAV_QUERY);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
}
function isMobileViewport() {
  return window.matchMedia(MOBILE_NAV_QUERY).matches;
}
function serverMobileViewport() {
  return false;
}

export function Navbar() {
  const { copy, t, language, changeLanguage: onLanguage } = useCopy();
  const { session, isAdmin } = useAuth();
  const { count } = useCart();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const onHome = pathname === '/';
  const [open, setOpen] = useState(false);
  const isMobile = useSyncExternalStore(
    subscribeToMobileViewport,
    isMobileViewport,
    serverMobileViewport,
  );
  const skipFocusRestore = useRef(false);
  const pendingAction = useRef<(() => void) | null>(null);
  const scrollFrame = useRef<number | null>(null);

  function cancelPreviewScroll() {
    if (scrollFrame.current !== null) cancelAnimationFrame(scrollFrame.current);
    scrollFrame.current = null;
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        [
          'ArrowUp',
          'ArrowDown',
          'PageUp',
          'PageDown',
          'Home',
          'End',
          ' ',
          'Tab',
          'Escape',
        ].includes(event.key)
      )
        cancelPreviewScroll();
    };
    window.addEventListener('wheel', cancelPreviewScroll, { passive: true });
    window.addEventListener('touchstart', cancelPreviewScroll, {
      passive: true,
    });
    window.addEventListener('pointerdown', cancelPreviewScroll, {
      passive: true,
    });
    window.addEventListener('resize', cancelPreviewScroll);
    window.addEventListener('popstate', cancelPreviewScroll);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      cancelPreviewScroll();
      window.removeEventListener('wheel', cancelPreviewScroll);
      window.removeEventListener('touchstart', cancelPreviewScroll);
      window.removeEventListener('pointerdown', cancelPreviewScroll);
      window.removeEventListener('resize', cancelPreviewScroll);
      window.removeEventListener('popstate', cancelPreviewScroll);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  function scrollToSection(id: string) {
    const section = document.getElementById(id);
    if (!section) return;
    cancelPreviewScroll();

    const headerHeight =
      document.querySelector('.site-header')?.getBoundingClientRect().height ??
      0;
    const top = Math.max(
      0,
      window.scrollY + section.getBoundingClientRect().top - headerHeight - 16,
    );
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    // Updating the fragment must not trigger a second, instant anchor jump.
    if (window.location.hash !== `#${id}`)
      void navigate({ hash: `#${id}` }, { state: { scrolled: true } });
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
    // Explicit, opt-in local preview. Production always follows reduced motion.
    const forcePreviewMotion =
      import.meta.env.DEV &&
      import.meta.env.VITE_PREVIEW_SMOOTH_SCROLL === 'true';
    if (!forcePreviewMotion) {
      window.scrollTo({ top, behavior: reduceMotion ? 'instant' : 'smooth' });
      return;
    }

    const start = window.scrollY;
    const distance = top - start;
    const duration = Math.min(800, Math.max(350, Math.abs(distance) * 0.22));
    const startedAt = performance.now();
    const step = (now: number) => {
      const progress = Math.min((now - startedAt) / duration, 1);
      const eased =
        progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
      window.scrollTo({ top: start + distance * eased, behavior: 'instant' });
      scrollFrame.current = progress < 1 ? requestAnimationFrame(step) : null;
    };
    scrollFrame.current = requestAnimationFrame(step);
  }

  function handleSectionClick(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const id = event.currentTarget.hash.slice(1);
    event.preventDefault();
    // On another page, go home; ScrollManager scrolls to the section.
    const go = () =>
      document.getElementById(id)
        ? scrollToSection(id)
        : void navigate(
            { pathname: '/', hash: `#${id}` },
            { viewTransition: true },
          );

    if (open) {
      // Wait for the mobile sheet to release its scroll lock.
      pendingAction.current = go;
      skipFocusRestore.current = true;
      setOpen(false);
    } else {
      go();
    }
  }

  useEffect(() => {
    const query = matchMedia(MOBILE_NAV_QUERY);
    const close = () => {
      if (!query.matches) {
        pendingAction.current = null;
        setOpen(false);
      }
    };
    query.addEventListener('change', close);
    return () => query.removeEventListener('change', close);
  }, []);
  const links = [
    ['home', copy.nav.home],
    ['collection', copy.nav.collection],
    ['case', copy.nav.case],
    ['story', copy.nav.story],
    ['contact', copy.nav.contact],
  ];
  // Same-page anchors on the landing page, /#section everywhere else.
  const sectionHref = (id: string) => (onHome ? `#${id}` : `/#${id}`);
  const account = session
    ? isAdmin
      ? { to: '/admin', label: t.nav.admin, Icon: LayoutDashboard }
      : { to: '/account', label: t.nav.account, Icon: UserRound }
    : { to: '/login', label: t.nav.login, Icon: UserRound };
  const cartLabel = fill(t.nav.cartLabel, { count });
  const closeMenu = () => setOpen(false);
  return (
    <>
      <a href="#main" className="skip-link">
        {copy.nav.skip}
      </a>
      <header className="site-header">
        <div className="container nav-inner">
          <Brand />
          <nav className="desktop-nav" aria-label={copy.footer.navigation}>
            {links.map(([id, label]) => (
              <a key={id} href={sectionHref(id)} onClick={handleSectionClick}>
                {label}
              </a>
            ))}
          </nav>
          <div className="nav-actions">
            <LanguageSwitch
              language={language}
              onChange={onLanguage}
              label={copy.nav.language}
            />
            <Link
              viewTransition
              to="/cart"
              className={buttonVariants({
                variant: 'ghost',
                size: 'icon',
                className: 'nav-icon',
              })}
              aria-label={cartLabel}
              aria-current={pathname === '/cart' ? 'page' : undefined}
            >
              <ShoppingBag className="size-5" strokeWidth={1.6} />
              {count > 0 && (
                <Badge className="nav-count" aria-hidden="true">
                  {count > 99 ? '99+' : count}
                </Badge>
              )}
            </Link>
            <Link
              viewTransition
              to={account.to}
              className={buttonVariants({
                variant: 'ghost',
                size: 'icon',
                className: 'nav-icon nav-account',
              })}
              aria-label={account.label}
              title={account.label}
              aria-current={pathname === account.to ? 'page' : undefined}
            >
              <account.Icon className="size-5" strokeWidth={1.6} />
            </Link>
            <Link
              viewTransition
              to="/shop"
              className={buttonVariants({
                className: 'button button-dark nav-cta',
              })}
              aria-current={pathname === '/shop' ? 'page' : undefined}
            >
              {copy.nav.cta}
              <ArrowUpRight className="size-3.75" />
            </Link>
            <Sheet
              open={open && isMobile}
              onOpenChange={(nextOpen) => {
                if (nextOpen) skipFocusRestore.current = false;
                setOpen(nextOpen && isMobileViewport());
              }}
              onOpenChangeComplete={(isOpen) => {
                if (!isOpen && pendingAction.current) {
                  const action = pendingAction.current;
                  pendingAction.current = null;
                  action();
                }
              }}
            >
              <SheetTrigger
                render={
                  <Button
                    variant="ghost"
                    className="menu-toggle"
                    aria-label={copy.nav.menu}
                  />
                }
              >
                <Menu size={23} />
              </SheetTrigger>
              <SheetContent
                side="top"
                className="mobile-menu"
                showCloseButton={false}
                finalFocus={() => !skipFocusRestore.current}
              >
                <div className="mobile-menu-top">
                  <SheetTitle>
                    <span className="wordmark">ARMORA</span>
                  </SheetTitle>
                  <SheetClose
                    render={
                      <Button
                        className="icon-button"
                        variant="ghost"
                        aria-label={copy.nav.close}
                      />
                    }
                  >
                    <X size={23} />
                  </SheetClose>
                </div>
                <nav aria-label={copy.footer.navigation}>
                  {links.map(([id, label], i) => (
                    <a
                      key={id}
                      href={sectionHref(id)}
                      onClick={handleSectionClick}
                    >
                      <span>0{i + 1}</span>
                      {label}
                      <ArrowUpRight size={25} />
                    </a>
                  ))}
                </nav>
                <nav className="mobile-shop-links" aria-label={t.nav.shop}>
                  <Link viewTransition to="/shop" onClick={closeMenu}>
                    <Store size={18} strokeWidth={1.6} />
                    {t.nav.shop}
                  </Link>
                  <Link viewTransition to="/cart" onClick={closeMenu}>
                    <ShoppingBag size={18} strokeWidth={1.6} />
                    {t.nav.cart}
                    {count > 0 && (
                      <Badge className="nav-count-inline">{count}</Badge>
                    )}
                  </Link>
                  <Link viewTransition to={account.to} onClick={closeMenu}>
                    <account.Icon size={18} strokeWidth={1.6} />
                    {account.label}
                  </Link>
                </nav>
                <p>Carry a Place.</p>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
    </>
  );
}
