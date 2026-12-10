import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Brand, Product } from '@shared/types';
import { ProductCard } from '../components/ProductCard';
import { Reveal } from '../components/Reveal';
import { Seo } from '../components/Seo';
import { api } from '../lib/api';
import { useSite } from '../lib/site';

export default function Brands() {
  const { data } = useSite();
  const brands = data?.brands ?? [];
  const [selected, setSelected] = useState<string>(brands[0]?.slug ?? '');
  const [products, setProducts] = useState<Product[]>([]);
  const [brand, setBrand] = useState<Brand | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    setLoading(true);
    api
      .get<{ brand: Brand; products: Product[] }>(`/api/brands/${encodeURIComponent(selected)}`)
      .then((payload) => {
        if (cancelled) return;
        setBrand(payload.brand);
        setProducts(payload.products);
      })
      .catch(() => {
        if (cancelled) return;
        setBrand(null);
        setProducts([]);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [selected]);

  return (
    <>
      <Seo
        title="Brand Information — VAPELAND Stocked Manufacturers"
        description="Read about the manufacturers VAPELAND stocks: their history, engineering approach, quality standards and the product lines we carry."
        image="/art/banner-3.svg"
      />

      <section className="relative overflow-hidden border-b border-white/8">
        <div className="glow-orb -top-32 left-1/3 h-72 w-72 bg-mint/12" />
        <div className="container-xl relative py-14 lg:py-20">
          <p className="eyebrow">Brand information</p>
          <h1 className="mt-4 max-w-3xl font-display text-[2.4rem] leading-[1.06] text-cream sm:text-5xl">
            The manufacturers <span className="gradient-text">we choose to stock.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-muted">
            Every brand in the VAPELAND catalogue passes a review of documentation quality, batch consistency and
            device safety. Here is what each one stands for.
          </p>
        </div>
      </section>

      <section className="container-xl py-12">
        <div className="grid gap-8 lg:grid-cols-[280px_1fr] lg:gap-12">
          <nav aria-label="Brand list" className="lg:sticky lg:top-28 lg:self-start">
            <ul className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
              {brands.map((item) => (
                <li key={item.id} className="shrink-0 lg:w-full">
                  <button
                    type="button"
                    onClick={() => setSelected(item.slug)}
                    className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${
                      selected === item.slug
                        ? 'border-mint/45 bg-mint/10 text-cream'
                        : 'border-white/8 bg-panel/70 text-muted hover:border-white/16 hover:text-cream'
                    }`}
                  >
                    <img src={item.image_url} alt="" className="h-8 w-8 rounded-lg object-cover" />
                    <span className="min-w-0">
                      <span className="block truncate font-display text-sm">{item.name}</span>
                      <span className="block text-[11px] text-muted">{item.country}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            {brand ? (
              <div key={brand.slug} id={brand.slug}>
                <div className="panel overflow-hidden">
                  <img src={brand.image_url} alt={brand.name} className="h-44 w-full object-cover sm:h-60" />
                  <div className="p-6 sm:p-8">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="chip border-mint/35 bg-mint/10 text-mint">{brand.country}</span>
                      <span className="chip">Founded {brand.founded_year}</span>
                      <span className="chip">{brand.product_count ?? products.length} products stocked</span>
                    </div>
                    <h2 className="mt-5 font-display text-3xl text-cream">{brand.name}</h2>
                    <p className="mt-1.5 text-sm text-mint">{brand.tagline}</p>
                    <p className="mt-5 text-[15px] leading-relaxed text-muted">{brand.description}</p>
                    <p className="mt-4 text-[15px] leading-relaxed text-muted whitespace-pre-line">{brand.story}</p>
                  </div>
                </div>

                <h3 className="mt-10 font-display text-xl text-cream">
                  {brand.name} in the catalogue
                </h3>
                {loading ? (
                  <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {[0, 1, 2].map((index) => (
                      <div key={index} className="panel h-72 animate-pulse bg-white/4" />
                    ))}
                  </div>
                ) : products.length === 0 ? (
                  <p className="mt-4 text-sm text-muted">
                    No catalogue entries for this brand yet. Visit a store for availability.
                  </p>
                ) : (
                  <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {products.map((product, index) => (
                      <Reveal key={product.id} delay={index * 60}>
                        <ProductCard product={product} index={index} />
                      </Reveal>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="panel h-64 animate-pulse bg-white/4" />
            )}

            <div className="panel mt-10 flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-display text-lg text-cream">Looking for a brand we don't list?</p>
                <p className="mt-1 text-sm text-muted">Tell us what you are looking for and our buying team will review it.</p>
              </div>
              <Link to="/contact" className="btn btn-ghost shrink-0">
                Contact us
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
