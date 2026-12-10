import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { Link, NavLink, Navigate, Outlet, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import type { AdminSchema, AdminUser } from '@shared/types';
import { Wordmark } from '../components/Wordmark';
import { api } from '../lib/api';
import Dashboard from './Dashboard';
import MediaPage from './MediaPage';
import MessagesPage from './MessagesPage';
import ResourcePage from './ResourcePage';
import SettingsPage from './SettingsPage';

interface AdminContextValue {
  user: AdminUser;
  schema: AdminSchema;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function useAdmin(): AdminContextValue {
  const context = useContext(AdminContext);
  if (!context) throw new Error('useAdmin must be used inside the admin shell');
  return context;
}

const FIXED_NAV = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/messages', label: 'Messages' },
  { to: '/admin/media', label: 'Media library' },
  { to: '/admin/settings', label: 'Website settings' },
];

const RESOURCE_ORDER = ['products', 'categories', 'brands', 'banners', 'sections', 'faqs', 'stores', 'pages', 'users'];

function Spinner({ label }: { label: string }) {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="flex items-center gap-3 text-sm text-white/45">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-mint/30 border-t-mint" />
        {label}
      </div>
    </div>
  );
}

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.post('/api/admin/login', { email, password });
      navigate('/admin', { replace: true });
      window.location.reload();
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Sign in failed.');
      setBusy(false);
    }
  }

  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-ink px-5 py-16">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-mint/10 blur-[120px]" />
      <div className="relative w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-4 text-center">
          <Wordmark />
          <div>
            <h1 className="font-display text-2xl font-semibold text-white">Content management</h1>
            <p className="mt-1.5 text-sm text-white/45">Sign in to manage the VAPELAND website.</p>
          </div>
        </div>

        <form onSubmit={submit} className="panel space-y-4 p-6">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-xs font-medium tracking-wide text-white/60">
              Email address
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-xl border border-line/80 bg-ink/70 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-mint/60 focus:ring-2 focus:ring-mint/15"
              placeholder="admin@vapeland.com"
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-xs font-medium tracking-wide text-white/60">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-xl border border-line/80 bg-ink/70 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-mint/60 focus:ring-2 focus:ring-mint/15"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-sm text-rose-200">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-white/30">
          <Link to="/" className="transition hover:text-mint">
            ← Back to vapeland.com
          </Link>
        </p>
      </div>
    </div>
  );
}

function AdminShell() {
  const [state, setState] = useState<{ loading: boolean; user: AdminUser | null; schema: AdminSchema | null }>({
    loading: true,
    user: null,
    schema: null,
  });
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const session = await api.get<{ user: AdminUser | null }>('/api/admin/session');
        if (!session.user) {
          if (!cancelled) setState({ loading: false, user: null, schema: null });
          return;
        }
        const schema = await api.get<AdminSchema>('/api/admin/schema');
        if (!cancelled) setState({ loading: false, user: session.user, schema });
      } catch {
        if (!cancelled) setState({ loading: false, user: null, schema: null });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const logout = useCallback(async () => {
    await api.post('/api/admin/logout').catch(() => undefined);
    window.location.assign('/admin/login');
  }, []);

  const contextValue = useMemo<AdminContextValue | null>(
    () => (state.user && state.schema ? { user: state.user, schema: state.schema } : null),
    [state.user, state.schema],
  );

  if (state.loading) return <Spinner label="Loading dashboard…" />;
  if (!state.user) return <Navigate to="/admin/login" replace />;
  if (!contextValue) return <Spinner label="Loading dashboard…" />;

  const resources = [...contextValue.schema.resources].sort(
    (a, b) => RESOURCE_ORDER.indexOf(a.key) - RESOURCE_ORDER.indexOf(b.key),
  );

  return (
    <AdminContext.Provider value={contextValue}>
      <div className="min-h-screen bg-ink text-white/80">
        <header className="sticky top-0 z-30 border-b border-line/70 bg-ink/85 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-[1500px] items-center justify-between gap-4 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                className="grid h-9 w-9 place-items-center rounded-lg border border-line text-white/60 lg:hidden"
                aria-label="Toggle navigation"
                aria-expanded={menuOpen}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              </button>
              <Link to="/admin">
                <Wordmark />
              </Link>
              <span className="hidden rounded-full border border-mint/25 bg-mint/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-mint sm:inline">
                Admin
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-medium text-white/85">{state.user.name}</p>
                <p className="text-[11px] uppercase tracking-wider text-mint/70">{state.user.role}</p>
              </div>
              <Link to="/" className="hidden rounded-lg border border-line px-3 py-2 text-xs text-white/60 transition hover:border-mint/40 hover:text-mint sm:block">
                View site
              </Link>
              <button
                type="button"
                onClick={() => void logout()}
                className="rounded-lg border border-line px-3 py-2 text-xs text-white/60 transition hover:border-rose-400/40 hover:text-rose-300"
              >
                Sign out
              </button>
            </div>
          </div>
        </header>

        <div className="mx-auto flex max-w-[1500px] gap-6 px-4 py-6 sm:px-6">
          <aside
            className={`${
              menuOpen ? 'block' : 'hidden'
            } w-full shrink-0 lg:block lg:w-60`}
          >
            <nav className="space-y-6 lg:sticky lg:top-24">
              <div>
                <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">Workspace</p>
                <ul className="space-y-0.5">
                  {FIXED_NAV.map((item) => (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.end}
                        onClick={() => setMenuOpen(false)}
                        className={({ isActive }) =>
                          `block rounded-lg px-3 py-2 text-sm transition ${
                            isActive ? 'bg-mint/12 text-mint' : 'text-white/55 hover:bg-white/5 hover:text-white/85'
                          }`
                        }
                      >
                        {item.label}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">Content</p>
                <ul className="space-y-0.5">
                  {resources.map((resource) => (
                    <li key={resource.key}>
                      <NavLink
                        to={`/admin/c/${resource.key}`}
                        onClick={() => setMenuOpen(false)}
                        className={({ isActive }) =>
                          `block rounded-lg px-3 py-2 text-sm transition ${
                            isActive ? 'bg-mint/12 text-mint' : 'text-white/55 hover:bg-white/5 hover:text-white/85'
                          }`
                        }
                      >
                        {resource.label}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            </nav>
          </aside>

          <main className="min-w-0 flex-1 pb-16">
            <Outlet />
          </main>
        </div>
      </div>
    </AdminContext.Provider>
  );
}

/**
 * Friendly deep links such as /admin/products reach the matching resource screen
 * instead of silently dropping the visitor back on the overview.
 */
const ADMIN_DEEP_LINKS: Record<string, string> = {
  products: 'products',
  product: 'products',
  categories: 'categories',
  category: 'categories',
  brands: 'brands',
  brand: 'brands',
  banners: 'banners',
  sections: 'sections',
  faqs: 'faqs',
  faq: 'faqs',
  stores: 'stores',
  store: 'stores',
  pages: 'pages',
  page: 'pages',
  users: 'users',
  team: 'users',
};

function AdminDeepLinkRedirect() {
  const { section } = useParams();
  const target = ADMIN_DEEP_LINKS[(section ?? '').toLowerCase()];
  return <Navigate to={target ? `/admin/c/${target}` : '/admin'} replace />;
}

export function AdminApp() {
  return (
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route element={<AdminShell />}>
        <Route index element={<Dashboard />} />
        <Route path="c/:resource" element={<ResourcePage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="media" element={<MediaPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path=":section" element={<AdminDeepLinkRedirect />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
}

export function AdminPageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-semibold text-white">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-white/45">{description}</p>}
      </div>
      {action}
    </div>
  );
}
