import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { SitePage } from '@shared/types';
import { RichText } from '../components/RichText';
import { Reveal } from '../components/Reveal';
import { Seo } from '../components/Seo';
import { api } from '../lib/api';
import { useSite } from '../lib/site';

const VALUES = [
  {
    title: 'Documentation first',
    body: 'Every product entry lists materials, specifications and compatibility. If a manufacturer withholds information, we publish that fact rather than filling the gap.',
  },
  {
    title: 'Specialists in store',
    body: 'Teams are trained on the hardware they sell — coil resistance, airflow, battery safety and maintenance — not on upselling.',
  },
  {
    title: 'Adults only, always',
    body: 'We never market to non-smokers, never sell to anyone below the legal vaping age and never operate an online shop.',
  },
];

const TIMELINE = [
  ['2019', 'First store opens in Soho, London, with 40 product lines.'],
  ['2021', 'Manchester Northern Quarter opens; in-store device clinic launches.'],
  ['2023', 'Dubai Marina and Berlin Mitte open; catalogue documentation standard introduced.'],
  ['2025', 'Toronto and Kuala Lumpur open; brand review programme formalised.'],
  ['2026', 'Catalogue published digitally — information only, no online sales.'],
];

export default function About() {
  const { data } = useSite();
  const [page, setPage] = useState<SitePage | null>(null);

  useEffect(() => {
    api
      .get<{ page: SitePage }>('/api/pages/about')
      .then((payload) => setPage(payload.page))
      .catch(() => setPage(null));
  }, []);

  return (
    <>
      <Seo
        title={page?.meta_title || 'About VAPELAND — Specialist Vapour Retail'}
        description={page?.meta_description || 'How VAPELAND documents products, trains store teams and reviews the manufacturers it stocks.'}
        image="/art/banner-2.svg"
      />

      <section className="relative overflow-hidden border-b border-white/8">
        <div className="glow-orb -top-32 left-1/4 h-80 w-80 bg-violet/16" />
        <div className="container-xl relative grid gap-12 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
          <div>
            <p className="eyebrow">About VAPELAND</p>
            <h1 className="mt-4 font-display text-[2.5rem] leading-[1.05] text-cream sm:text-5xl lg:text-[3.6rem]">
              {page?.title ?? 'A specialist retailer built on documentation, not hype.'}
            </h1>
            <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-muted">{page?.intro}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to="/products" className="btn btn-primary">
                Product catalogue
              </Link>
              <Link to="/stores" className="btn btn-ghost">
                Our stores
              </Link>
            </div>
          </div>
          <Reveal delay={100}>
            <img
              src="/art/banner-2.svg"
              alt="VAPELAND store interior"
              className="h-full max-h-[26rem] w-full rounded-3xl border border-white/10 object-cover"
            />
          </Reveal>
        </div>
      </section>

      <section className="container-xl grid gap-14 py-16 lg:grid-cols-[1.15fr_0.85fr] lg:py-24">
        <div>
          {page ? <RichText body={page.body} /> : <div className="panel h-64 animate-pulse bg-white/4" />}
        </div>

        <aside className="space-y-4">
          <div className="panel p-6">
            <p className="eyebrow">At a glance</p>
            <dl className="mt-5 space-y-4 text-sm">
              {[
                ['Founded', '2019, Soho, London'],
                ['Stores', `${data?.stores.length ?? 6} across 4 countries`],
                ['Catalogue', `${data?.categories.reduce((sum, item) => sum + (item.product_count ?? 0), 0) || 12} documented products`],
                ['Online sales', 'None — in-store only'],
                ['Age policy', '18+ / legal vaping age'],
              ].map(([label, value]) => (
                <div key={label} className="flex items-start justify-between gap-4 border-b border-white/6 pb-3 last:border-0 last:pb-0">
                  <dt className="text-muted">{label}</dt>
                  <dd className="text-right text-cream">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="panel p-6">
            <p className="eyebrow">Compliance</p>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              VAPELAND operates as an information and retail brand. Product information is published for adults of
              legal vaping age. Nothing on this site constitutes medical advice, and no product is offered for sale
              online.
            </p>
          </div>
        </aside>
      </section>

      <section className="border-y border-white/8 bg-coal/70 py-16">
        <div className="container-xl">
          <p className="eyebrow">What we stand for</p>
          <h2 className="mt-3 font-display text-3xl text-cream sm:text-4xl">Three commitments.</h2>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {VALUES.map((value, index) => (
              <Reveal key={value.title} delay={index * 80}>
                <div className="panel h-full p-6">
                  <span className="font-display text-sm text-mint">0{index + 1}</span>
                  <h3 className="mt-4 font-display text-lg text-cream">{value.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{value.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="container-xl py-16 lg:py-24">
        <p className="eyebrow">Milestones</p>
        <h2 className="mt-3 font-display text-3xl text-cream sm:text-4xl">Seven years, six cities.</h2>
        <ol className="mt-10 space-y-0 border-l border-white/10">
          {TIMELINE.map(([year, text], index) => (
            <Reveal key={year} delay={index * 60} as="li" className="relative pb-8 pl-8 last:pb-0">
              <span className="absolute top-1.5 -left-[5px] h-2.5 w-2.5 rounded-full bg-mint" />
              <p className="font-display text-sm text-mint">{year}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p>
            </Reveal>
          ))}
        </ol>
      </section>
    </>
  );
}
