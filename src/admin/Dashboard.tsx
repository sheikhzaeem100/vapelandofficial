import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { AdminStats } from '@shared/types';
import { api, formatDate } from '../lib/api';
import { AdminPageHeader, useAdmin } from './AdminApp';

const CARDS: { key: keyof AdminStats; label: string; to: string; hint?: string }[] = [
  { key: 'products', label: 'Catalogue entries', to: '/admin/c/products', hint: 'published + drafts' },
  { key: 'categories', label: 'Categories', to: '/admin/c/categories' },
  { key: 'brands', label: 'Brands', to: '/admin/c/brands' },
  { key: 'faqs', label: 'FAQ entries', to: '/admin/c/faqs' },
  { key: 'stores', label: 'Store locations', to: '/admin/c/stores' },
  { key: 'messages', label: 'Enquiries', to: '/admin/messages' },
];

export default function Dashboard() {
  const { user } = useAdmin();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<AdminStats>('/api/admin/stats')
      .then(setStats)
      .catch((loadError: unknown) =>
        setError(loadError instanceof Error ? loadError.message : 'Could not load statistics.'),
      );
  }, []);

  return (
    <>
      <AdminPageHeader
        title={`Welcome back, ${user.name.split(' ')[0]}`}
        description="Everything published on the VAPELAND website is managed from here and stored in the live database."
      />

      {error && (
        <p className="mb-4 rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-sm text-rose-200">{error}</p>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {CARDS.map((card) => (
          <Link key={card.key} to={card.to} className="panel panel-hover p-4">
            <p className="text-[11px] uppercase tracking-wider text-white/40">{card.label}</p>
            <p className="mt-2 font-display text-3xl font-semibold text-white">
              {stats ? String(stats[card.key]) : '—'}
            </p>
            {card.hint && <p className="mt-1 text-[11px] text-white/30">{card.hint}</p>}
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="panel p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white">Recently updated products</h2>
            <Link to="/admin/c/products" className="text-xs text-mint hover:underline">
              Manage
            </Link>
          </div>
          {stats?.recentProducts.length ? (
            <ul className="divide-y divide-line/60">
              {stats.recentProducts.map((product) => (
                <li key={product.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="truncate text-sm text-white/80">{product.name}</span>
                  <span className="flex shrink-0 items-center gap-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider ${
                        product.status === 'published'
                          ? 'bg-mint/12 text-mint'
                          : 'bg-amber-400/12 text-amber-300'
                      }`}
                    >
                      {product.status}
                    </span>
                    <span className="text-xs text-white/30">{formatDate(product.updated_at)}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-white/35">No products yet.</p>
          )}
        </section>

        <section className="panel p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white">Latest enquiries</h2>
            <Link to="/admin/messages" className="text-xs text-mint hover:underline">
              Open inbox
            </Link>
          </div>
          {stats?.recentMessages.length ? (
            <ul className="divide-y divide-line/60">
              {stats.recentMessages.map((message) => (
                <li key={message.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate text-sm text-white/80">{message.subject}</span>
                    <span className="block truncate text-xs text-white/35">{message.name}</span>
                  </span>
                  <span className="shrink-0 text-xs text-white/30">{formatDate(message.created_at)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-white/35">No enquiries yet.</p>
          )}
        </section>
      </div>

      <section className="panel mt-4 p-5">
        <h2 className="font-display text-lg font-semibold text-white">Quick actions</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to="/admin/c/products?new=1" className="btn-primary text-sm">
            Add product entry
          </Link>
          <Link to="/admin/c/banners" className="btn-ghost text-sm">
            Edit homepage banners
          </Link>
          <Link to="/admin/settings" className="btn-ghost text-sm">
            Update contact details
          </Link>
          <Link to="/admin/c/pages" className="btn-ghost text-sm">
            Edit legal pages
          </Link>
        </div>
        <p className="mt-4 text-xs text-white/30">
          Signed in as {user.email} · role {user.role}
        </p>
      </section>
    </>
  );
}
