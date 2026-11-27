import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Product, Scent } from '../lib/commerce';

type CatalogState = {
  status: 'loading' | 'ready' | 'error';
  products: Product[];
  scents: Scent[];
};

/**
 * Products + scents. Shoppers get active products only; with
 * `includeInactive`, admins (via RLS) also get hidden ones.
 */
export function useCatalog({ includeInactive = false } = {}) {
  const [state, setState] = useState<CatalogState>({
    status: supabase ? 'loading' : 'error',
    products: [],
    scents: [],
  });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const products = supabase
      .from('products')
      .select('*')
      .order('sort_order')
      .order('id');
    void Promise.all([
      includeInactive ? products : products.eq('is_active', true),
      supabase.from('scents').select('*').order('sort_order'),
    ]).then(([productResult, scentResult]) => {
      if (!active) return;
      setState(
        productResult.error || scentResult.error
          ? { status: 'error', products: [], scents: [] }
          : {
              status: 'ready',
              products: productResult.data,
              scents: scentResult.data,
            },
      );
    });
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
