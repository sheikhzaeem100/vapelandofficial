import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Product } from '@shared/types';
import { ProductCard } from '../components/ProductCard';
import { Reveal } from '../components/Reveal';
import { Seo } from '../components/Seo';
import { api } from '../lib/api';
import { useSite } from '../lib/site';

const SORTS = [
  { value: 'featured', label: 'Featured' },
  { value: 'name', label: 'Name A–Z' },
  { value: 'newest', label: 'Newest' },
  { value: 'category', label: 'Category' },
];

export default function Products() {
  const { data } = useSite();
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(params.get('q') ?? '');

  const category = params.get('category') ?? '';
  const brand = params.get('brand') ?? '';
  const sort = params.get('sort') ?? 'featured';

  useEffect(() => {
    setSearch(params.get('q') ?? '');
  }, [params]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const query = new URLSearchParams();
      if (search) query.set('q', search);
      if (category) query.set('category', category);
      if (brand) query.set('brand', brand);
      query.set('sort', sort);
      setLoading(true);
      api
        .get<{ products: Product[] }>(`/api/products?${query.toString()}`)
        .then((payload) => setProducts(payload.products))
        .catch(() => setProducts([]))
        .finally(() => setLoading(false));
    }, search ? 220 : 0);
    return () => window.clearTimeout(timer);
  }, [search, category, brand, sort]);

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const activeFilters = useMemo(
    () => [
      category ? { key: 'category', label: data?.categories.find((item) => item.slug === category)?.name ?? category } : null,
      brand ? { key: 'brand', label: data?.brands.find((item) => item.slug === brand)?.name ?? brand } : null,
      params.get('q') ? { key: 'q', label: `“${params.get('q')}”` } : null,
    ].filter(Boolean) as { key: string; label: string }[],
    [category, brand, params, data],
  );

  return (
    <>
      <Seo
        title="Product Catalogue — VAPELAND Device & E-Liquid Information"
        description="Search the VAPELAND catalogue of pod systems, disposable devices, e-liquids and accessories. Specifications and materials only — no online sales."
        image="/art/banner-1.svg"
      />

      <section className="relative overflow-hidden border-b border-white/8">
        <div className="glow-orb -top-40 right-0 h-80 w-80 bg-mint/14" />
        <div className="container-xl relative py-14 lg:py-20">
          <p className="eyebrow">Product information catalogue</p>
          <h1 className="mt-4 max-w-3xl font-display text-[2.4rem] leading-[1.06] text-cream sm:text-5xl">
            Every device, documented <span className="gradient-text">before you visit.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-muted">
            Search {products.length || 12} catalogue entries by name, flavour or specification. This catalogue is
            informational: VAPELAND does not sell products online.
          </p>
        </div>
      </section>

      <section className="container-xl py-10">
        <div className="panel sticky top-[88px] z-20 p-4 md:p-5">
          <div className="grid gap-3 md:grid-cols-[1.6fr_1fr_1fr_0.8fr]">
            <label className="relative block">
              <span className="sr-only">Search the catalogue</span>
              <svg
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
                <path d="m16.5 16.5 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <input
                type="search"
                value={search}
                onChange={(event) => update('q', event.target.value)}
                placeholder="Search devices, flavours, specs…"
                className="field pl-9"
                aria-label="Search the catalogue"
              />
            </label>

            <select
              value={category}
              onChange={(event) => update('category', event.target.value)}
              className="field"
              aria-label="Filter by category"
            >
              <option value="">All categories</option>
              {(data?.categories ?? []).map((item) => (
                <option key={item.id} value={item.slug}>
                  {item.name}
                </option>
              ))}
            </select>

            <select
              value={brand}
              onChange={(event) => update('brand', event.target.value)}
              className="field"
              aria-label="Filter by brand"
            >
              <option value="">All brands</option>
              {(data?.brands ?? []).map((item) => (
                <option key={item.id} value={item.slug}>
                  {item.name}
                </option>
              ))}
            </select>

            <select
              value={sort}
              onChange={(event) => update('sort', event.target.value)}
              className="field"
              aria-label="Sort products"
            >
              {SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {activeFilters.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {activeFilters.map((filter) => (
                <button
                  key={filter.key}
                  type="button"
                  onClick={() => update(filter.key, '')}
                  className="chip border-mint/40 bg-mint/10 text-mint"
                >
                  {filter.label}
                  <span aria-hidden="true">×</span>
                  <span className="sr-only">Remove filter</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => setParams(new URLSearchParams(), { replace: true })}
                className="text-[11px] tracking-[0.16em] text-muted uppercase hover:text-cream"
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        <div className="mt-6 flex items-center justify-between">
          <p className="text-xs tracking-[0.16em] text-muted uppercase" aria-live="polite">
            {loading ? 'Searching…' : `${products.length} ${products.length === 1 ? 'entry' : 'entries'}`}
          </p>
          <p className="hidden text-xs text-muted sm:block">Information only · Available in store</p>
        </div>

        {loading ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <div key={index} className="panel h-80 animate-pulse bg-white/4" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="panel mt-6 p-12 text-center">
            <p className="font-display text-xl text-cream">No entries match that search.</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              Try a different device name, brand or flavour note — or clear the filters to see the full catalogue.
            </p>
            <button type="button" onClick={() => setParams(new URLSearchParams(), { replace: true })} className="btn btn-ghost mt-6">
              Reset filters
            </button>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product, index) => (
              <Reveal key={product.id} delay={Math.min(index * 50, 300)}>
                <ProductCard product={product} index={index} />
              </Reveal>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
