import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Product } from '@shared/types';
import { ProductCard } from '../components/ProductCard';
import { Reveal } from '../components/Reveal';
import { Seo } from '../components/Seo';
import { api } from '../lib/api';

export default function ProductDetail() {
  const { slug = '' } = useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    setProduct(null);
    setError(null);
    api
      .get<{ product: Product; related: Product[] }>(`/api/products/${encodeURIComponent(slug)}`)
      .then((payload) => {
        if (cancelled) return;
        setProduct(payload.product);
        setRelated(payload.related ?? []);
        setActiveImage(payload.product.image_url);
      })
      .catch((err: Error) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (error) {
    return (
      <div className="container-xl py-24 text-center">
        <Seo title="Product not found — VAPELAND" noIndex />
        <p className="eyebrow">404</p>
        <h1 className="mt-3 font-display text-3xl text-cream">That catalogue entry is unavailable.</h1>
        <p className="mt-3 text-sm text-muted">{error}</p>
        <Link to="/products" className="btn btn-primary mt-7">
          Back to the catalogue
        </Link>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container-xl py-16">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="panel aspect-square animate-pulse bg-white/4" />
          <div className="space-y-4">
            <div className="h-6 w-32 animate-pulse rounded bg-white/6" />
            <div className="h-12 w-3/4 animate-pulse rounded bg-white/6" />
            <div className="h-24 animate-pulse rounded bg-white/4" />
          </div>
        </div>
      </div>
    );
  }

  const gallery = [product.image_url, ...product.gallery].filter(Boolean);

  return (
    <>
      <Seo
        title={`${product.name} — VAPELAND Product Information`}
        description={product.short_description || product.description.slice(0, 155)}
        image={product.image_url}
      />

      <div className="container-xl pt-8">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-[11px] tracking-[0.16em] text-muted uppercase">
          <Link to="/" className="hover:text-cream">Home</Link>
          <span aria-hidden="true">/</span>
          <Link to="/products" className="hover:text-cream">Catalogue</Link>
          <span aria-hidden="true">/</span>
          {product.category_slug && (
            <>
              <Link to={`/products?category=${product.category_slug}`} className="hover:text-cream">
                {product.category_name}
              </Link>
              <span aria-hidden="true">/</span>
            </>
          )}
          <span className="text-cream">{product.name}</span>
        </nav>
      </div>

      <section className="container-xl grid gap-10 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:py-14">
        <div>
          <div className="panel overflow-hidden bg-gradient-to-b from-raised/80 to-coal p-4">
            <img
              src={activeImage}
              alt={product.name}
              className="mx-auto aspect-square w-full max-w-lg object-contain"
            />
          </div>
          {gallery.length > 1 && (
            <div className="mt-3 flex gap-3">
              {gallery.map((image) => (
                <button
                  key={image}
                  type="button"
                  onClick={() => setActiveImage(image)}
                  className={`panel h-20 w-20 overflow-hidden p-1 transition ${
                    activeImage === image ? 'ring-2 ring-mint/60' : 'opacity-70 hover:opacity-100'
                  }`}
                  aria-label="View product image"
                >
                  <img src={image} alt="" className="h-full w-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            {product.category_name && <span className="chip">{product.category_name}</span>}
            {product.featured === 1 && <span className="chip border-mint/40 bg-mint/10 text-mint">Featured</span>}
            <span className="chip border-white/12 text-muted">Information only</span>
          </div>

          <h1 className="mt-5 font-display text-[2.1rem] leading-[1.08] text-cream sm:text-[2.6rem]">{product.name}</h1>
          {product.brand_name && (
            <p className="mt-2 text-sm text-muted">
              by{' '}
              <Link to={`/brands#${product.brand_slug}`} className="text-mint hover:underline">
                {product.brand_name}
              </Link>
            </p>
          )}

          <p className="mt-5 text-[15px] leading-relaxed text-muted">{product.short_description}</p>

          <div className="mt-6 grid grid-cols-2 gap-3">
            {[
              ['Nicotine', product.nicotine_strength],
              ['Puff count', product.puff_count],
            ]
              .filter(([, value]) => Boolean(value))
              .map(([label, value]) => (
                <div key={label} className="panel p-4">
                  <p className="text-[10px] tracking-[0.18em] text-muted uppercase">{label}</p>
                  <p className="mt-1.5 font-display text-lg text-cream">{value}</p>
                </div>
              ))}
          </div>

          {product.flavor_notes && (
            <div className="mt-4 panel p-4">
              <p className="text-[10px] tracking-[0.18em] text-muted uppercase">Flavour profile</p>
              <p className="mt-1.5 text-sm text-cream">{product.flavor_notes}</p>
            </div>
          )}

          <div className="mt-6 rounded-2xl border border-mint/25 bg-mint/8 p-5">
            <p className="font-display text-sm text-cream">Available in store</p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
              VAPELAND does not sell online. Visit one of our stores to see this product in person — our team can
              confirm stock and answer questions. Age verification applies.
            </p>
            <Link to="/stores" className="btn btn-primary mt-4 w-full sm:w-auto">
              Find a store
            </Link>
          </div>
        </div>
      </section>

      <section className="border-t border-white/8">
        <div className="container-xl grid gap-12 py-14 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <h2 className="font-display text-2xl text-cream">About this product</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted whitespace-pre-line">{product.description}</p>

            {product.features.length > 0 && (
              <>
                <h3 className="mt-9 font-display text-lg text-cream">Highlights</h3>
                <ul className="mt-4 space-y-3">
                  {product.features.map((feature) => (
                    <li key={feature} className="flex gap-3 text-sm leading-relaxed text-muted">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-mint" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <div className="panel h-fit p-6">
            <p className="eyebrow">Specifications</p>
            <dl className="mt-5 divide-y divide-white/6">
              {product.specs.map((spec) => (
                <div key={spec.label} className="flex items-start justify-between gap-5 py-3">
                  <dt className="text-[13px] text-muted">{spec.label}</dt>
                  <dd className="text-right text-[13px] text-cream">{spec.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-[11px] leading-relaxed text-muted">
              Specifications are supplied by the manufacturer and reviewed by our buying team. Informational only —
              not medical advice.
            </p>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="border-t border-white/8 bg-coal/60">
          <div className="container-xl py-14">
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-display text-2xl text-cream">Related entries</h2>
              <Link to="/products" className="text-[11px] tracking-[0.16em] text-mint uppercase hover:underline">
                All products
              </Link>
            </div>
            <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item, index) => (
                <Reveal key={item.id} delay={index * 60}>
                  <ProductCard product={item} index={index} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
