import { Link } from 'react-router-dom';
import { Seo } from '../components/Seo';

export default function NotFound() {
  return (
    <>
      <Seo title="Page not found — VAPELAND" noIndex />
      <section className="container-xl grid min-h-[62vh] place-items-center py-20 text-center">
        <div>
          <p className="font-display text-7xl text-mint/30">404</p>
          <h1 className="mt-4 font-display text-3xl text-cream sm:text-4xl">This page has gone up in vapour.</h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
            The link may be outdated. Try the catalogue, or find your nearest VAPELAND store.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/" className="btn btn-primary">
              Back home
            </Link>
            <Link to="/products" className="btn btn-ghost">
              Product catalogue
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
