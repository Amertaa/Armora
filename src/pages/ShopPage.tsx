import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Check, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
  ErrorNotice,
  LoadingRows,
  NotConfigured,
  PageHeader,
} from '../components/shop/Feedback';
import { useCart } from '../context/CartContext';
import { useCatalog } from '../hooks/useCatalog';
import { fill, useCopy } from '../hooks/useCopy';
import {
  LOW_STOCK,
  MAX_QUANTITY,
  formatRupiah,
  type Product,
} from '../lib/commerce';
import { productImage, scentClass } from '../lib/productMedia';
import { supabase } from '../lib/supabase';

export default function ShopPage() {
  const { t } = useCopy();
  const catalog = useCatalog();
  const [params, setParams] = useSearchParams();
  const filter = params.get('scent') ?? 'all';
  const visible =
    filter === 'all'
      ? catalog.products
      : catalog.products.filter((product) => product.scent_id === filter);

  return (
    <div className="container page-section">
      <PageHeader
        eyebrow={t.shop.eyebrow}
        title={t.shop.title}
        italic={t.shop.italic}
      >
        <p>{t.shop.intro}</p>
      </PageHeader>
      {!supabase ? (
        <NotConfigured />
      ) : catalog.status === 'error' ? (
        <ErrorNotice onRetry={catalog.reload}>{t.common.loadError}</ErrorNotice>
      ) : catalog.status === 'loading' ? (
        <LoadingRows rows={3} />
      ) : (
        <>
          <ToggleGroup
            spacing={0}
            value={[filter]}
            onValueChange={(value) => {
              const next = value[0];
              if (!next) return;
              setParams(next === 'all' ? {} : { scent: next }, {
                replace: true,
              });
            }}
            className="shop-filter"
            aria-label={t.shop.filterLabel}
          >
            <ToggleGroupItem value="all" className="shop-filter-item">
              {t.shop.all}
            </ToggleGroupItem>
            {catalog.scents.map((scent) => (
              <ToggleGroupItem
                key={scent.id}
                value={scent.id}
                className="shop-filter-item"
              >
                {scent.name}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          {visible.length === 0 ? (
            <p className="empty-note">{t.shop.empty}</p>
          ) : (
            <div className="product-grid">
              {visible.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function ProductCard({ product }: { product: Product }) {
  const { t, language } = useCopy();
  const cart = useCart();
  const [added, setAdded] = useState(false);
  const inCart = cart.quantityOf(product.id);
  const max = Math.min(product.stock, MAX_QUANTITY);
  const soldOut = product.stock <= 0;
  const description =
    language === 'id' ? product.description_id : product.description_en;

  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(false), 1600);
    return () => clearTimeout(timer);
  }, [added]);

  return (
    <Card
      render={<article />}
      className={`product-card ${scentClass(product)}`}
    >
      <div className="product-image">
        <img
          src={productImage(product)}
          alt=""
          loading="lazy"
          decoding="async"
          width="1000"
          height="1000"
        />
        <Badge variant="secondary" className="product-format">
          {t.shop.formats[product.format]}
        </Badge>
      </div>
      <CardContent className="product-copy">
        <h2 className="product-name">{product.name}</h2>
        {description && <p className="product-description">{description}</p>}
        <div className="product-meta">
          <strong className="product-price">
            {formatRupiah(product.price)}
          </strong>
          <span className={`product-stock ${soldOut ? 'is-out' : ''}`}>
            {soldOut
              ? t.shop.soldOut
              : product.stock <= LOW_STOCK
                ? fill(t.shop.lowStock, { count: product.stock })
                : fill(t.shop.stock, { count: product.stock })}
          </span>
        </div>
        <Button
          className="button button-dark product-add"
          disabled={soldOut || inCart >= max}
          aria-label={fill(t.shop.addLabel, { name: product.name })}
          onClick={() => {
            cart.add(product.id, 1, max);
            setAdded(true);
          }}
        >
          {added ? t.shop.added : soldOut ? t.shop.soldOut : t.shop.add}
          {added ? <Check className="size-4" /> : <Plus className="size-4" />}
        </Button>
        <p className="product-in-cart" aria-live="polite">
          {inCart > 0 && (
            <>
              {fill(t.shop.inCart, { count: inCart })} ·{' '}
              <Link viewTransition to="/cart">
                {t.shop.viewCart}
              </Link>
            </>
          )}
        </p>
      </CardContent>
    </Card>
  );
}
