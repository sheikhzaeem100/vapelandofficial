import { useEffect, useState } from 'react';
import type { ContactMessage } from '@shared/types';
import { api, formatDate } from '../lib/api';
import { AdminPageHeader } from './AdminApp';

const FILTERS = ['all', 'new', 'read', 'archived'] as const;

export default function MessagesPage() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
  const [openId, setOpenId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      const result = await api.get<{ messages: ContactMessage[] }>('/api/admin/messages');
      setMessages(result.messages);
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load enquiries.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function setStatus(id: number, status: ContactMessage['status']) {
    try {
      await api.patch(`/api/admin/messages/${id}`, { status });
      setMessages((current) => current.map((message) => (message.id === id ? { ...message, status } : message)));
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Could not update the enquiry.');
    }
  }

  async function remove(id: number) {
    if (!window.confirm('Delete this enquiry permanently?')) return;
    try {
      await api.delete(`/api/admin/messages/${id}`);
      setMessages((current) => current.filter((message) => message.id !== id));
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Could not delete the enquiry.');
    }
  }

  const visible = messages.filter((message) => filter === 'all' || message.status === filter);
  const newCount = messages.filter((message) => message.status === 'new').length;

  return (
    <>
      <AdminPageHeader
        title="Contact enquiries"
        description={`${messages.length} total · ${newCount} unread. Messages submitted through the public contact form.`}
      />

      {error && (
        <p role="alert" className="mb-4 rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-sm text-rose-200">
          {error}
        </p>
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setFilter(option)}
            className={`rounded-lg border px-3 py-1.5 text-xs capitalize transition ${
              filter === option
                ? 'border-mint/50 bg-mint/10 text-mint'
                : 'border-line text-white/50 hover:border-white/25 hover:text-white/80'
            }`}
          >
            {option}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {loading ? (
          <p className="text-sm text-white/40">Loading enquiries…</p>
        ) : visible.length === 0 ? (
          <p className="panel px-4 py-10 text-center text-sm text-white/35">No enquiries in this view.</p>
        ) : (
          visible.map((message) => {
            const open = openId === message.id;
            return (
              <article key={message.id} className="panel overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    setOpenId(open ? null : message.id);
                    if (!open && message.status === 'new') void setStatus(message.id, 'read');
                  }}
                  className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left"
                >
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      {message.status === 'new' && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-mint" />}
                      <span className="truncate text-sm font-medium text-white/85">{message.subject}</span>
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-white/40">
                      {message.name} · {message.email}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-3">
                    <span className="text-xs text-white/30">{formatDate(message.created_at)}</span>
                    <span className="text-white/25">{open ? '−' : '+'}</span>
                  </span>
                </button>

                {open && (
                  <div className="border-t border-line/60 px-4 py-4">
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-white/70">{message.message}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <a href={`mailto:${message.email}?subject=Re: ${encodeURIComponent(message.subject)}`} className="btn-primary text-xs">
                        Reply by email
                      </a>
                      <button type="button" onClick={() => void setStatus(message.id, 'read')} className="btn-ghost text-xs">
                        Mark read
                      </button>
                      <button type="button" onClick={() => void setStatus(message.id, 'archived')} className="btn-ghost text-xs">
                        Archive
                      </button>
                      <button
                        type="button"
                        onClick={() => void remove(message.id)}
                        className="rounded-lg border border-line px-3 py-2 text-xs text-white/45 transition hover:border-rose-400/50 hover:text-rose-300"
                      >
                        Delete
                      </button>
                      <span className="ml-auto text-[11px] uppercase tracking-wider text-white/25">{message.status}</span>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </>
  );
}
