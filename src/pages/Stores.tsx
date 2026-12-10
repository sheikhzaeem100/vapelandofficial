import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Reveal } from '../components/Reveal';
import { Seo } from '../components/Seo';
import { setting, useSite } from '../lib/site';

export default function Stores() {
  const { data, settings } = useSite();
  const stores = data?.stores ?? [];
  const countries = useMemo(() => ['All', ...Array.from(new Set(stores.map((store) => store.country)))], [stores]);
  const [country, setCountry] = useState('All');
  const [query, setQuery] = useState('');

  const filtered = stores.filter((store) => {
    const matchesCountry = country === 'All' || store.country === country;
    const haystack = `${store.name} ${store.city} ${store.country} ${store.address}`.toLowerCase();
    return matchesCountry && haystack.includes(query.trim().toLowerCase());
  });

  return (
    <>
      <Seo
        title="Store Locations — Find a VAPELAND Near You"
        description="VAPELAND store locations across London, Manchester, Berlin, Dubai, Toronto and Kuala Lumpur, with addresses, opening hours and contact details."
        image="/art/banner-1.svg"
      />

      <section className="relative overflow-hidden border-b border-white/8">
        <div className="glow-orb -top-40 right-1/4 h-72 w-72 bg-violet/16" />
        <div className="container-xl relative py-14 lg:py-20">
          <p className="eyebrow">Store locations</p>
          <h1 className="mt-4 max-w-3xl font-display text-[2.4rem] leading-[1.06] text-cream sm:text-5xl">
            Six stores, <span className="gradient-text">four countries.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-muted">
            Products are available in store only. Each location offers device demonstrations, coil fitting and
            age-verified service from trained staff.
          </p>
        </div>
      </section>

      <section className="container-xl py-10">
        <div className="panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <label className="relative flex-1">
            <span className="sr-only">Search stores by city or country</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by city, country or address…"
              className="field"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {countries.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCountry(item)}
                className={`chip ${country === item ? 'border-mint/45 bg-mint/12 text-mint' : ''}`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-5 text-xs tracking-[0.16em] text-muted uppercase" aria-live="polite">
          {filtered.length} {filtered.length === 1 ? 'location' : 'locations'}
        </p>

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          {filtered.map((store, index) => (
            <Reveal key={store.id} delay={index * 60}>
              <article className="panel panel-hover h-full overflow-hidden">
                <img src={store.image_url} alt={store.name} className="h-40 w-full object-cover" loading="lazy" />
                <div className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="font-display text-xl text-cream">{store.name}</h2>
                      <p className="mt-1 text-sm text-mint">
                        {store.city}, {store.country}
                      </p>
                    </div>
                    <span className="chip shrink-0 border-mint/30 bg-mint/10 text-mint">Open today</span>
                  </div>

                  <dl className="mt-5 space-y-3 text-[13px]">
                    <div className="flex gap-3">
                      <dt className="w-16 shrink-0 text-muted">Address</dt>
                      <dd className="text-cream">{store.address}</dd>
                    </div>
                    <div className="flex gap-3">
                      <dt className="w-16 shrink-0 text-muted">Hours</dt>
                      <dd className="text-cream">{store.hours}</dd>
                    </div>
                    <div className="flex gap-3">
                      <dt className="w-16 shrink-0 text-muted">Phone</dt>
                      <dd>
                        <a href={`tel:${store.phone.replace(/\s/g, '')}`} className="text-cream hover:text-mint">
                          {store.phone}
                        </a>
                      </dd>
                    </div>
                    <div className="flex gap-3">
                      <dt className="w-16 shrink-0 text-muted">Email</dt>
                      <dd>
                        <a href={`mailto:${store.email}`} className="break-all text-cream hover:text-mint">
                          {store.email}
                        </a>
                      </dd>
                    </div>
                  </dl>

                  <a
                    href={store.map_url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="btn btn-ghost mt-5 w-full"
                  >
                    Open in maps
                  </a>
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="panel mt-6 p-12 text-center">
            <p className="font-display text-xl text-cream">No stores match that search.</p>
            <p className="mt-2 text-sm text-muted">Try another city, or contact us and we will point you to the nearest location.</p>
            <Link to="/contact" className="btn btn-primary mt-6">
              Contact us
            </Link>
          </div>
        )}

        <div className="panel mt-10 grid gap-6 p-6 sm:grid-cols-3">
          {[
            ['Head office', setting(settings, 'contact.address', 'London')],
            ['Phone', setting(settings, 'contact.phone', '+44 20 7946 0912')],
            ['Opening hours', setting(settings, 'contact.hours', 'Mon–Sat, 10:00–20:00')],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-[10px] tracking-[0.18em] text-muted uppercase">{label}</p>
              <p className="mt-1.5 text-sm text-cream">{value}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
