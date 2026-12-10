import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { useSite } from '../lib/site';

export default function Faqs() {
  const { data } = useSite();
  const faqs = data?.faqs ?? [];
  const categories = useMemo(() => ['All', ...Array.from(new Set(faqs.map((faq) => faq.category)))], [faqs]);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<number | null>(faqs[0]?.id ?? null);

  const filtered = faqs.filter((faq) => {
    const matchesCategory = category === 'All' || faq.category === category;
    const haystack = `${faq.question} ${faq.answer}`.toLowerCase();
    return matchesCategory && haystack.includes(query.trim().toLowerCase());
  });

  return (
    <>
      <Seo
        title="Frequently Asked Questions — VAPELAND"
        description="Answers about VAPELAND products, age policy, store services, device care and our information-only catalogue."
      />

      <section className="relative overflow-hidden border-b border-white/8">
        <div className="glow-orb -top-40 right-1/3 h-72 w-72 bg-violet/14" />
        <div className="container-xl relative py-14 lg:py-20">
          <p className="eyebrow">Frequently asked questions</p>
          <h1 className="mt-4 max-w-3xl font-display text-[2.4rem] leading-[1.06] text-cream sm:text-5xl">
            Straight answers, <span className="gradient-text">no small print.</span>
          </h1>
        </div>
      </section>

      <section className="container-xl py-10">
        <div className="grid gap-8 lg:grid-cols-[240px_1fr] lg:gap-12">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <label className="block">
              <span className="sr-only">Search questions</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search questions…"
                className="field"
              />
            </label>
            <div className="mt-4 flex flex-wrap gap-2 lg:flex-col">
              {categories.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  className={`chip lg:w-full lg:justify-start ${
                    category === item ? 'border-mint/45 bg-mint/12 text-mint' : ''
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs tracking-[0.16em] text-muted uppercase" aria-live="polite">
              {filtered.length} {filtered.length === 1 ? 'question' : 'questions'}
            </p>

            <div className="mt-4 divide-y divide-white/8 overflow-hidden rounded-2xl border border-white/8 bg-panel/70">
              {filtered.map((faq) => {
                const isOpen = open === faq.id;
                return (
                  <div key={faq.id}>
                    <button
                      type="button"
                      onClick={() => setOpen(isOpen ? null : faq.id)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left transition hover:bg-white/3"
                    >
                      <span className="min-w-0">
                        <span className="block text-[10px] tracking-[0.18em] text-mint uppercase">{faq.category}</span>
                        <span className="mt-1 block font-display text-[15px] text-cream sm:text-base">{faq.question}</span>
                      </span>
                      <span
                        className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white/12 text-muted transition ${
                          isOpen ? 'rotate-45 border-mint/40 text-mint' : ''
                        }`}
                        aria-hidden="true"
                      >
                        +
                      </span>
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-6 text-sm leading-relaxed text-muted">{faq.answer}</div>
                    )}
                  </div>
                );
              })}
            </div>

            {filtered.length === 0 && (
              <div className="panel mt-4 p-12 text-center">
                <p className="font-display text-xl text-cream">No questions match that search.</p>
                <Link to="/contact" className="btn btn-primary mt-6">
                  Ask us directly
                </Link>
              </div>
            )}

            <div className="panel mt-8 flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-display text-lg text-cream">Still need an answer?</p>
                <p className="mt-1 text-sm text-muted">Our team replies to enquiries within one business day.</p>
              </div>
              <Link to="/contact" className="btn btn-primary shrink-0">
                Contact us
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
