import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AgeGate } from './AgeGate';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

/**
 * Restores scroll position on navigation. The app uses the declarative
 * <BrowserRouter>/<Routes> API, so react-router's <ScrollRestoration />
 * (which requires a data router) cannot be used here.
 */
function ScrollToTop() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname, search]);

  return null;
}

export function SiteLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[110] focus:rounded-full focus:bg-mint focus:px-5 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
      <AgeGate />
      <ScrollToTop />
    </div>
  );
}
