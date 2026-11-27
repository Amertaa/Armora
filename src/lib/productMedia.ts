import { media } from '../data/media';
import type { Product } from './commerce';

/** Local product imagery: scent visuals, otherwise the case / collection shot. */
export function productImage(product: Pick<Product, 'scent_id' | 'format'>) {
  const scent = product.scent_id as keyof typeof media.scents | null;
  if (scent && scent in media.scents) return media.scents[scent];
  return product.format === 'case_only' ? media.caseDetail : media.hero;
}

/** Matches the .scent-* colour classes used on the landing page. */
export function scentClass(product: Pick<Product, 'scent_id'>) {
  return product.scent_id ? `scent-${product.scent_id}` : 'scent-neutral';
}
