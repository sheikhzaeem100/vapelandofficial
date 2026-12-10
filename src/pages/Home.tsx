import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { SiteSection } from '@shared/types';
import { ProductCard } from '../components/ProductCard';
import { Reveal } from '../components/Reveal';
import { Seo } from '../components/Seo';
import { setting, useSite } from '../lib/site';

const STATS = [
  { value: '06', label: 'Cities worldwide' },
  { value: '12', label: 'Documented products' },
  { value: '05', label: 'Reviewed manufacturers' },
  { value: '2019', label: 'Founded in Soho' },
];

export default function Home() {
  const { data, loading, settings } = useSite();
  const [slide, setSlide] = useState(0);

  const banners = data?.banners ?? [];

  useEffect(() => {
    if (banners.length < 2) return;
    const timer = window.setInterval(() => setSlide((value) => (value + 1) % banners.length), 8000);
    return () => window.clearInterval(timer);
  }, [banners.length]);

  const banner = banners[slide % Math.max(banners.length, 1)];
  const section = (key: string): SiteSection | undefined => data?.sections.find((item) => item.key === key);

  return (
    <>
      <Seo
        title={setting(settings, 'seo.title', 'VAPELAND — Premium Vape Retail & Product Information')}
        description={setting(settings, 'seo.description')}
        image="/art/og-default.svg"
      />

      {/* ---------------------------------------------------------- hero */}
      <section className="relative overflow-hidden">
        <div className="glow-orb -top-40 -left-24 h-[26rem] w-[26rem] bg-mint/14" />
        <div className="glow-orb top-20 right-0 h-[30rem] w-[30rem] bg-violet/14" />
        <div className="grid-lines absolute inset-0 opacity-40" />

        <div className="container-xl relative grid items-center gap-14 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div>
            <Reveal>
              <div className="flex flex-wrap items-center gap-3">
                <span className="chip border-mint/35 bg-mint/10 text-mint">18+ information only</span>
                <span className="chip">In-store retail · No online sales</span>
              </div>
            </Reveal>

            <Reveal delay={80}>
              <p className="eyebrow mt-8">{banner?.eyebrow ?? 'The VAPELAND catalogue'}</p>
              <h1 className="mt-4 font-display text-[2.6rem] leading-[1.02] font-semibold text-cream sm:text-6xl lg:text-[4.1rem]">
                {banner?.title ? (
                  <>
                    {banner.title.split(' ').slice(0, -2).join(' ')}{' '}
                    <span className="gradient-text">{banner.title.split(' ').slice(-2).join(' ')}</span>
                  </>
                ) : (
                  <>
                    Vapour retail, <span className="gradient-text">documented properly.</span>
                  </>
                )}
              </h1>
              <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-muted">
                {banner?.subtitle ??
                  'A specialist catalogue of premium devices, pod systems and e-liquids, published for adults of legal vaping age and available in store.'}
              </p>
            </Reveal>

            <Reveal delay={160}>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <Link to={banner?.cta_url || '/products'} className="btn btn-primary">
                  {banner?.cta_label || 'Browse the catalogue'}
                </Link>
                <Link to="/stores" className="btn btn-ghost">
                  Store locations
                </Link>
              </div>
            </Reveal>

            {banners.length > 1 && (
              <div className="mt-10 flex items-center gap-3">
                {banners.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSlide(index)}
                    aria-label={`Show slide ${index + 1}: ${item.title}`}
                    aria-pressed={index === slide}
                    className={`h-1 rounded-full transition-all ${
                      index === slide ? 'w-10 bg-mint' : 'w-5 bg-white/20 hover:bg-white/40'
                    }`}
                  />
                ))}
                <span className="ml-1 text-[11px] tracking-[0.2em] text-muted uppercase">
                  0{slide + 1} / 0{banners.length}
                </span>
              </div>
            )}
          </div>

          <Reveal delay={120} className="relative">
            <div className="panel relative overflow-hidden rounded-[2rem] p-2">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[1.6rem] sm:aspect-[5/4] lg:aspect-[4/5]">
                <img
                  src={banner?.image_url || '/art/hero-main.svg'}
                  alt={banner?.title ?? 'VAPELAND premium device collection'}
                  className="h-full w-full object-cover"
                  fetchPriority="high"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" />
                <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-4 rounded-2xl border border-white/12 bg-ink/70 p-4 backdrop-blur-md">
                  <div>
                    <p className="text-[10px] tracking-[0.22em] text-mint uppercase">Collection spotlight</p>
                    <p className="mt-1 font-display text-base text-cream">
                      {data?.featured[0]?.name ?? 'Aurora X Pod Kit'}
                    </p>
                  </div>
                  <Link
                    to={data?.featured[0] ? `/products/${data.featured[0].slug}` : '/products'}
                    className="btn btn-ghost px-4 py-2 text-xs"
                  >
                    Details
                  </Link>
                </div>
              </div>
            </div>
            <div className="panel absolute -bottom-6 -left-4 hidden w-52 animate-float p-4 sm:block">
              <p className="text-[10px] tracking-[0.2em] text-muted uppercase">In-store only</p>
              <p className="mt-2 text-sm leading-snug text-cream">
                Every device is documented, not sold online.
              </p>
            </div>
          </Reveal>
        </div>

        <div className="container-xl relative pb-6">
          <div className="hairline" />
          <dl className="grid grid-cols-2 gap-6 py-8 md:grid-cols-4">
            {STATS.map((stat) => (
              <div key={stat.label}>
                <dt className="font-display text-3xl text-cream">{stat.value}</dt>
                <dd className="mt-1 text-[11px] tracking-[0.18em] text-muted uppercase">{stat.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ------------------------------------------------------ brand strip */}
      {data && data.brands.length > 0 && (
        <section aria-label="Brands stocked at VAPELAND" className="overflow-hidden border-y border-white/8 bg-coal py-5">
          <div className="flex w-max animate-marquee items-center gap-14 pr-14">
            {[...data.brands, ...data.brands].map((brand, index) => (
              <span
                key={`${brand.id}-${index}`}
                className="font-display text-sm tracking-[0.34em] whitespace-nowrap text-muted/70 uppercase"
              >
                {brand.name}
                <span className="ml-14 text-mint/40">◆</span>
              </span>
            ))}
          </div>
        </section>
      )}

      {/* ---------------------------------------------------- catalogue intro */}
      <section className="container-xl py-20 lg:py-28">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <p className="eyebrow">{section('catalogue-intro')?.subtitle ?? 'A catalogue, not a shop'}</p>
            <h2 className="mt-4 font-display text-3xl leading-tight text-cream sm:text-[2.6rem]">
              {section('catalogue-intro')?.title ?? 'Everything we stock, documented properly.'}
            </h2>
            <p className="mt-6 text-[15px] leading-relaxed text-muted">
              {section('catalogue-intro')?.body ??
                'VAPELAND publishes specifications, materials and compatibility notes for every product we carry. There is no cart and no checkout — products are available in store, where our team can answer questions and verify age.'}
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {[
                ['Declared materials', 'Every device lists housing, coil and pod materials.'],
                ['Traceable batches', 'Manufacturing codes recorded for each product line.'],
                ['No online sales', 'This site never takes orders or payments.'],
                ['Specialist advice', 'Trained teams in six cities, not sales targets.'],
              ].map(([title, body]) => (
                <div key={title} className="panel p-4">
                  <p className="font-display text-sm text-cream">{title}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted">{body}</p>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal delay={100} className="relative">
            <div className="grid grid-cols-2 gap-4">
              <img
                src="/art/product-aurora-x-pod-kit.svg"
                alt="Aurora X pod kit product information"
                loading="lazy"
                className="col-span-2 aspect-[16/10] w-full rounded-2xl border border-white/10 object-cover"
              />
              <img
                src="/art/product-nebula-air-mini.svg"
                alt="Nebula Air Mini pod system"
                loading="lazy"
                className="aspect-square w-full rounded-2xl border border-white/10 object-cover"
              />
              <img
                src="/art/product-solstice-mango-ice-60ml.svg"
                alt="Solstice Mango Ice e-liquid"
                loading="lazy"
                className="aspect-square w-full rounded-2xl border border-white/10 object-cover"
              />
            </div>
          </Reveal>
        </div>
      </section>

      {/* --------------------------------------------------------- categories */}
      <section className="container-xl pb-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow">Shop by category</p>
            <h2 className="mt-3 font-display text-3xl text-cream sm:text-4xl">Four families, one standard.</h2>
          </div>
          <Link to="/products" className="btn btn-ghost">
            All products
          </Link>
        </div>

        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(data?.categories ?? []).map((category, index) => (
            <Reveal key={category.id} delay={index * 60}>
              <Link
                to={`/products?category=${category.slug}`}
                className="panel panel-hover group flex h-full flex-col justify-between p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="font-display text-lg text-cream group-hover:text-mint">{category.name}</h3>
                    <span className="chip">{category.product_count ?? 0}</span>
                  </div>
                  <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted">{category.description}</p>
                </div>
                <span className="mt-6 inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-mint uppercase">
                  Explore
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------------- featured */}
      <section className="border-y border-white/8 bg-coal/70 py-20">
        <div className="container-xl">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eyebrow">Selected devices</p>
              <h2 className="mt-3 font-display text-3xl text-cream sm:text-4xl">Featured in the catalogue</h2>
            </div>
            <Link to="/products" className="btn btn-ghost">
              View all 12
            </Link>
          </div>

          {loading ? (
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((index) => (
                <div key={index} className="panel h-80 animate-pulse bg-white/4" />
              ))}
            </div>
          ) : (
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {(data?.featured ?? []).map((product, index) => (
                <Reveal key={product.id} delay={index * 70}>
                  <ProductCard product={product} index={index} />
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* --------------------------------------------------------- standards */}
      <section className="container-xl py-20 lg:py-28">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal>
            <p className="eyebrow">{section('standards')?.subtitle ?? 'The standards behind the shelf'}</p>
            <h2 className="mt-4 font-display text-3xl leading-tight text-cream sm:text-[2.6rem]">
              {section('standards')?.title ?? 'Three questions we ask every manufacturer.'}
            </h2>
            <p className="mt-6 text-[15px] leading-relaxed text-muted">{section('standards')?.body}</p>
            <Link to="/about" className="btn btn-ghost mt-8">
              Our approach
            </Link>
          </Reveal>

          <div className="space-y-4">
            {[
              {
                step: '01',
                title: 'Declared materials',
                body: 'Housing, coil and pod materials published for every device, including alternatives when a manufacturer changes suppliers.',
              },
              {
                step: '02',
                title: 'Traceable batches',
                body: 'Batch codes and manufacturing dates recorded so any unit in a store can be traced back to its production run.',
              },
              {
                step: '03',
                title: 'Repairable, not disposable',
                body: 'We prioritise devices with replaceable coils and available spare parts. If it cannot be maintained, we say so.',
              },
            ].map((item, index) => (
              <Reveal key={item.step} delay={index * 90}>
                <div className="panel flex gap-5 p-6">
                  <span className="font-display text-2xl text-mint/70">{item.step}</span>
                  <div>
                    <h3 className="font-display text-lg text-cream">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{item.body}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ brands */}
      <section className="border-y border-white/8 bg-coal/70 py-20">
        <div className="container-xl">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eyebrow">{section('brands-teaser')?.subtitle ?? 'The makers we work with'}</p>
              <h2 className="mt-3 font-display text-3xl text-cream sm:text-4xl">
                {section('brands-teaser')?.title ?? 'A deliberately short list.'}
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">{section('brands-teaser')?.body}</p>
            </div>
            <Link to="/brands" className="btn btn-ghost">
              Brand information
            </Link>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {(data?.brands ?? []).map((brand, index) => (
              <Reveal key={brand.id} delay={index * 60}>
                <Link
                  to={`/brands#${brand.slug}`}
                  className="panel panel-hover group flex h-full flex-col p-5 text-center"
                >
                  <img
                    src={brand.image_url}
                    alt={`${brand.name} brand`}
                    loading="lazy"
                    className="mx-auto h-24 w-full rounded-xl object-cover"
                  />
                  <p className="mt-4 font-display text-sm text-cream group-hover:text-mint">{brand.name}</p>
                  <p className="mt-1 text-[11px] tracking-[0.16em] text-muted uppercase">{brand.country}</p>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ stores */}
      <section className="container-xl py-20 lg:py-28">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr]">
          <Reveal>
            <p className="eyebrow">{section('stores-teaser')?.subtitle ?? 'Six cities, one standard'}</p>
            <h2 className="mt-4 font-display text-3xl leading-tight text-cream sm:text-[2.6rem]">
              {section('stores-teaser')?.title ?? 'Specialists, not sales assistants.'}
            </h2>
            <p className="mt-6 text-[15px] leading-relaxed text-muted">{section('stores-teaser')?.body}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/stores" className="btn btn-primary">
                All store locations
              </Link>
              <Link to="/contact" className="btn btn-ghost">
                Contact the team
              </Link>
            </div>
          </Reveal>

          <div className="grid gap-4 sm:grid-cols-2">
            {(data?.stores ?? []).slice(0, 4).map((store, index) => (
              <Reveal key={store.id} delay={index * 70}>
                <Link to="/stores" className="panel panel-hover block overflow-hidden">
                  <img
                    src={store.image_url}
                    alt={`${store.name} store`}
                    loading="lazy"
                    className="h-32 w-full object-cover"
                  />
                  <div className="p-4">
                    <p className="font-display text-sm text-cream">{store.city}</p>
                    <p className="mt-1 text-[11px] tracking-[0.16em] text-muted uppercase">{store.country}</p>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------------- faq */}
      <section className="border-t border-white/8 bg-coal/60 py-20">
        <div className="container-xl grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="eyebrow">Common questions</p>
            <h2 className="mt-3 font-display text-3xl text-cream sm:text-4xl">Answers before you visit.</h2>
            <Link to="/faqs" className="btn btn-ghost mt-8">
              All questions
            </Link>
          </div>
          <div className="space-y-3">
            {(data?.faqs ?? []).slice(0, 4).map((faq) => (
              <details key={faq.id} className="panel group p-5 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-center justify-between gap-4 text-sm text-cream">
                  {faq.question}
                  <span className="text-mint transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------------- cta */}
      <section className="container-xl py-20">
        <div className="panel relative overflow-hidden p-10 text-center md:p-16">
          <div className="glow-orb -top-24 left-1/2 h-72 w-72 -translate-x-1/2 bg-mint/20" />
          <div className="relative">
            <p className="eyebrow">Visit VAPELAND</p>
            <h2 className="mx-auto mt-4 max-w-2xl font-display text-3xl leading-tight text-cream sm:text-[2.6rem]">
              Come in, ask anything, leave informed.
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-muted">
              Our teams will verify age in store and walk you through device specifications, coil compatibility and
              maintenance. No online orders, no pressure.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/stores" className="btn btn-primary">
                Find your nearest store
              </Link>
              <Link to="/contact" className="btn btn-ghost">
                Contact us
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
