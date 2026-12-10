import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { setting, useSite } from '../lib/site';
import { Wordmark } from './Wordmark';

const NAV = [
  { to: '/products', label: 'Catalogue' },
  { to: '/brands', label: 'Brands' },
  { to: '/about', label: 'About' },
  { to: '/stores', label: 'Stores' },
  { to: '/faqs', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];

export function SiteHeader() {
  const { settings } = useSite();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <>
      <div className="bg-mint text-ink">
        <div className="container-xl flex items-center justify-center gap-3 py-2 text-center text-[11px] font-semibold tracking-[0.14em] uppercase">
          <span className="hidden h-1.5 w-1.5 rounded-full bg-ink/60 sm:block" />
          <span>{setting(settings, 'announce.text', 'Informational catalogue only — available in store.')}</span>
        </div>
      </div>

      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${scrolled ? 'nav-blur' : 'border-b border-transparent'}`}
      >
        <div className="container-xl flex h-[72px] items-center justify-between gap-6">
          <Link to="/" aria-label="VAPELAND home" className="shrink-0">
            <Wordmark />
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-full px-4 py-2 text-sm transition-colors ${
                    isActive ? 'text-mint' : 'text-cream/70 hover:text-cream'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/stores" className="btn btn-primary hidden sm:inline-flex">
              Find a store
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>

            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              className="btn btn-ghost px-3 lg:hidden"
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? 'Close menu' : 'Open menu'}
            >
              <span className="relative block h-4 w-5">
                <span
                  className={`absolute left-0 h-[1.5px] w-5 bg-current transition-all ${open ? 'top-2 rotate-45' : 'top-0.5'}`}
                />
                <span className={`absolute top-2 left-0 h-[1.5px] w-5 bg-current transition-opacity ${open ? 'opacity-0' : ''}`} />
                <span
                  className={`absolute left-0 h-[1.5px] w-5 bg-current transition-all ${open ? 'top-2 -rotate-45' : 'top-3.5'}`}
                />
              </span>
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div id="mobile-nav" className="fixed inset-0 z-50 bg-ink/97 lg:hidden">
          <div className="container-xl flex h-[72px] items-center justify-between">
            <Wordmark />
            <button type="button" className="btn btn-ghost px-3" onClick={() => setOpen(false)} aria-label="Close menu">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <nav aria-label="Mobile" className="container-xl mt-6 flex flex-col gap-1">
            {[{ to: '/', label: 'Home' }, ...NAV].map((item, index) => (
              <NavLink
                key={item.to}
                to={item.to}
                className="animate-fade-in flex items-center justify-between border-b border-white/6 py-4 font-display text-2xl"
                style={{ animationDelay: `${index * 45}ms` }}
              >
                {item.label}
                <span className="text-mint">↗</span>
              </NavLink>
            ))}
            <Link to="/stores" className="btn btn-primary mt-6 w-full">
              Find a store
            </Link>
            <Link to="/admin" className="btn btn-ghost mt-2 w-full">
              Staff dashboard
            </Link>
          </nav>
        </div>
      )}
    </>
  );
}
