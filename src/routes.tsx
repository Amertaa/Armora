import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router';
import { RequireAuth } from './components/RequireAuth';
import { SiteLayout } from './components/SiteLayout';
import { prefetchCatalog } from './hooks/useCatalog';
import HomePage from './pages/HomePage';

// The landing page loads eagerly; shop pages load on demand. The router
// fetches a page's code before it switches, so the current page stays on
// screen (no loading flash) until the next one can render complete.
const pages = {
  shop: () => import('./pages/ShopPage'),
  cart: () => import('./pages/CartPage'),
  login: () => import('./pages/LoginPage'),
  register: () => import('./pages/RegisterPage'),
  account: () => import('./pages/AccountPage'),
  admin: () => import('./pages/AdminPage'),
  notFound: () => import('./pages/NotFoundPage'),
};

const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({
  Component: (await load()).default,
});

// New routes also go in SPA_ROUTES in vite.config.ts.
export const routes: RouteObject[] = [
  {
    element: <SiteLayout />,
    // Direct visit to a lazy page (e.g. /shop): keep the header and footer.
    hydrateFallbackElement: <SiteLayout loading />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'shop', lazy: page(pages.shop) },
      { path: 'cart', lazy: page(pages.cart) },
      { path: 'login', lazy: page(pages.login) },
      { path: 'register', lazy: page(pages.register) },
      {
        element: <RequireAuth />,
        children: [{ path: 'account', lazy: page(pages.account) }],
      },
      {
        element: <RequireAuth admin />,
        children: [{ path: 'admin', lazy: page(pages.admin) }],
      },
      { path: '*', lazy: page(pages.notFound) },
    ],
  },
];

/**
 * Once the first page is idle, warm the shopper pages and the catalog so the
 * first click on Shop/Cart/Login is instant. Admin code loads on demand.
 */
export function preloadWhenIdle() {
  const run = () => {
    void Promise.all([
      pages.shop(),
      pages.cart(),
      pages.login(),
      pages.register(),
      pages.account(),
    ]).catch(() => {
      // Offline or a deploy changed the chunk names: the click loads it again.
    });
    prefetchCatalog();
  };
  if ('requestIdleCallback' in window)
    requestIdleCallback(run, { timeout: 4000 });
  else setTimeout(run, 2000);
}
