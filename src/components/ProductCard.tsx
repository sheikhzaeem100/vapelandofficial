import { Link } from 'react-router-dom';
import type { Product } from '@shared/types';

export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  return (
    <Link
      to={`/products/${product.slug}`}
      className="panel panel-hover group flex h-full flex-col overflow-hidden"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-raised to-ink">
        <img
          src={product.image_url || '/art/hero-main.svg'}
          alt={`${product.name} product information`}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
        />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-ink/85 to-transparent" />
        <div className="absolute top-3 left-3 flex flex-wrap gap-2">
          {product.category_name && <span className="chip bg-ink/70">{product.category_name}</span>}
          {product.featured === 1 && (
            <span className="chip border-mint/40 bg-mint/15 text-mint">Featured</span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-[11px] tracking-[0.2em] text-muted uppercase">{product.brand_name ?? 'VAPELAND'}</p>
        <h3 className="mt-2 font-display text-lg leading-snug text-cream transition-colors group-hover:text-mint">
          {product.name}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{product.short_description}</p>

        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-white/8 pt-4 text-[11px]">
          {product.nicotine_strength && (
            <div>
              <dt className="tracking-[0.14em] text-muted/70 uppercase">Nicotine</dt>
              <dd className="mt-1 text-cream">{product.nicotine_strength}</dd>
            </div>
          )}
          {product.puff_count && (
            <div>
              <dt className="tracking-[0.14em] text-muted/70 uppercase">Rating</dt>
              <dd className="mt-1 text-cream">{product.puff_count}</dd>
            </div>
          )}
        </dl>

        <span className="mt-5 inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-mint uppercase">
          View information
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>
    </Link>
  );
}
