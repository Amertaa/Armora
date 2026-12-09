import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Product, Scent } from '../lib/commerce';

type CatalogState = {
  status: 'loading' | 'ready' | 'error';
  products: Product[];
  scents: Scent[];
};

// The shopper catalog (active products) is the same for every visitor, so
// it is kept for the tab: returning to /shop shows it at once and refreshes
// it in the background. The admin view (inactive products too) always
// fetches fresh.
let shopperCatalog: CatalogState | null = null;
let shopperRequest: Promise<CatalogState> | null = null;

async function fetchCatalog(includeInactive: boolean): Promise<CatalogState> {
  if (!supabase) return { status: 'error', products: [], scents: [] };
  const products = supabase
    .from('products')
    .select('*')
    .order('sort_order')
    .order('id');
  const [productResult, scentResult] = await Promise.all([
    includeInactive ? products : products.eq('is_active', true),
    supabase.from('scents').select('*').order('sort_order'),
  ]);
  if (productResult.error || scentResult.error)
    return { status: 'error', products: [], scents: [] };
  const next: CatalogState = {
    status: 'ready',
    products: productResult.data,
    scents: scentResult.data,
  };
  if (!includeInactive) shopperCatalog = next;
  return next;
}

/** One shared request for the shopper catalog at a time. */
function fetchShopperCatalog() {
  shopperRequest ??= fetchCatalog(false).finally(() => {
    shopperRequest = null;
  });
  return shopperRequest;
}

/** Warm the shopper catalog before the first visit to /shop. */
export function prefetchCatalog() {
  if (supabase && !shopperCatalog) void fetchShopperCatalog();
}

/**
 * Products + scents. Shoppers get active products only; with
 * `includeInactive`, admins (via RLS) also get hidden ones.
 */
export function useCatalog({ includeInactive = false } = {}) {
  const [state, setState] = useState<CatalogState>(
    () =>
      (!includeInactive && shopperCatalog) || {
        status: supabase ? 'loading' : 'error',
        products: [],
        scents: [],
      },
  );
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void (includeInactive ? fetchCatalog(true) : fetchShopperCatalog()).then(
      (next) => {
        if (!active) return;
        // A failed background refresh keeps the catalog already on screen.
        setState((current) =>
          next.status === 'error' && current.status === 'ready'
            ? current
            : next,
        );
      },
    );
    return () => {
      active = false;
    };
  }, [includeInactive, version]);

  return {
    ...state,
    reload: () => {
      setState((current) => ({ ...current, status: 'loading' }));
      setVersion((current) => current + 1);
    },
    /** Apply a saved row locally without refetching. */
    upsertProduct: (product: Product) => {
      setState((current) => ({
        ...current,
        products: current.products.some((p) => p.id === product.id)
          ? current.products.map((p) => (p.id === product.id ? product : p))
          : [...current.products, product],
      }));
    },
  };
}
