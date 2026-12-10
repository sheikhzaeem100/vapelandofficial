import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { SitePage } from '@shared/types';
import { RichText } from '../components/RichText';
import { Seo } from '../components/Seo';
import { api } from '../lib/api';

/** Renders the admin-managed legal pages (privacy policy and terms & conditions). */
export default function Legal({ slug }: { slug: 'privacy' | 'terms' }) {
  const [page, setPage] = useState<SitePage | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPage(null);
    setError(null);
    api
      .get<{ page: SitePage }>(`/api/pages/${slug}`)
      .then((payload) => setPage(payload.page))
      .catch((err: Error) => setError(err.message));
  }, [slug]);

  const updated = page?.updated_at
    ? new Date(page.updated_at.replace(' ', 'T')).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : null;

  return (
    <>
      <Seo
        title={page?.meta_title || (slug === 'privacy' ? 'Privacy Policy — VAPELAND' : 'Terms & Conditions — VAPELAND')}
        description={page?.meta_description || ''}
      />

      <section className="border-b border-white/8">
        <div className="container-xl py-12 lg:py-16">
          <nav aria-label="Breadcrumb" className="text-[11px] tracking-[0.16em] text-muted uppercase">
            <Link to="/" className="hover:text-cream">Home</Link>
            <span className="mx-2" aria-hidden="true">/</span>
            <span className="text-cream">{slug === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}</span>
          </nav>
          <h1 className="mt-5 max-w-3xl font-display text-[2.2rem] leading-[1.1] text-cream sm:text-[2.8rem]">
            {page?.title ?? (slug === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions')}
          </h1>
          {page?.intro && <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">{page.intro}</p>}
          {updated && <p className="mt-5 text-xs text-muted">Last updated {updated}</p>}
        </div>
      </section>

      <section className="container-xl grid gap-10 py-12 lg:grid-cols-[1fr_260px] lg:gap-14">
        <div>
          {error ? (
            <p className="panel p-8 text-sm text-muted">
              This document is not available right now. Please try again shortly.
            </p>
          ) : page ? (
            <RichText body={page.body} />
          ) : (
            <div className="space-y-3">
              {[0, 1, 2, 3, 4].map((index) => (
                <div key={index} className="h-16 animate-pulse rounded-xl bg-white/4" />
              ))}
            </div>
          )}
        </div>

        <aside className="space-y-3 lg:sticky lg:top-28 lg:self-start">
          <div className="panel p-5">
            <p className="eyebrow">Related</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                ['/privacy', 'Privacy Policy'],
                ['/terms', 'Terms & Conditions'],
                ['/faqs', 'Frequently asked questions'],
                ['/contact', 'Contact us'],
              ].map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className={to === `/${slug}` ? 'text-mint' : 'text-muted hover:text-cream'}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="panel p-5">
            <p className="eyebrow">Age policy</p>
            <p className="mt-3 text-[13px] leading-relaxed text-muted">
              VAPELAND content and stores are restricted to adults of legal vaping age. Nicotine is an addictive
              substance.
            </p>
          </div>
        </aside>
      </section>
    </>
  );
}
