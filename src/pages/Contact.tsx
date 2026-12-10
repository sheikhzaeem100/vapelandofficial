import { useState } from 'react';
import { Seo } from '../components/Seo';
import { api } from '../lib/api';
import { setting, useSite } from '../lib/site';

const SUBJECTS = ['General enquiry', 'Product information', 'Store & stock', 'Brand partnership', 'Careers', 'Press'];

export default function Contact() {
  const { settings } = useSite();
  const [form, setForm] = useState({ name: '', email: '', subject: SUBJECTS[0], message: '' });
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setState('sending');
    try {
      await api.post('/api/contact', form);
      setState('sent');
      setForm({ name: '', email: '', subject: SUBJECTS[0], message: '' });
    } catch (err) {
      setError((err as Error).message);
      setState('idle');
    }
  };

  const channels = [
    ['Email', setting(settings, 'contact.email', 'hello@vapeland.com'), `mailto:${setting(settings, 'contact.email', 'hello@vapeland.com')}`],
    ['Phone', setting(settings, 'contact.phone', '+44 20 7946 0912'), `tel:${setting(settings, 'contact.phone', '').replace(/\s/g, '')}`],
    ['WhatsApp', setting(settings, 'contact.whatsapp', ''), `https://wa.me/${setting(settings, 'contact.whatsapp', '').replace(/\D/g, '')}`],
  ];

  return (
    <>
      <Seo
        title="Contact VAPELAND — Enquiries, Stock & Partnerships"
        description="Contact the VAPELAND team about product information, store stock, partnerships or press. Head office in Soho, London."
      />

      <section className="relative overflow-hidden border-b border-white/8">
        <div className="glow-orb -top-36 left-1/3 h-72 w-72 bg-mint/12" />
        <div className="container-xl relative py-14 lg:py-20">
          <p className="eyebrow">Contact us</p>
          <h1 className="mt-4 max-w-3xl font-display text-[2.4rem] leading-[1.06] text-cream sm:text-5xl">
            Talk to a <span className="gradient-text">real specialist.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-muted">
            Questions about a device, a specification or a store? Send a message and the team will reply within one
            business day.
          </p>
        </div>
      </section>

      <section className="container-xl grid gap-10 py-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
        <div className="panel p-6 sm:p-8">
          <h2 className="font-display text-xl text-cream">Send a message</h2>
          <p className="mt-1.5 text-sm text-muted">Fields marked with an asterisk are required.</p>

          {state === 'sent' ? (
            <div className="mt-6 rounded-2xl border border-mint/30 bg-mint/10 p-6">
              <p className="font-display text-lg text-cream">Message received.</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Thank you — your enquiry is in our queue. A member of the VAPELAND team will respond by email within
                one business day.
              </p>
              <button type="button" onClick={() => setState('idle')} className="btn btn-ghost mt-5">
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="field-label">Full name *</span>
                  <input
                    required
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    className="field"
                    autoComplete="name"
                    maxLength={80}
                  />
                </label>
                <label className="block">
                  <span className="field-label">Email address *</span>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(event) => setForm({ ...form, email: event.target.value })}
                    className="field"
                    autoComplete="email"
                    maxLength={120}
                  />
                </label>
              </div>

              <label className="block">
                <span className="field-label">Subject</span>
                <select
                  value={form.subject}
                  onChange={(event) => setForm({ ...form, subject: event.target.value })}
                  className="field"
                >
                  {SUBJECTS.map((subject) => (
                    <option key={subject} value={subject}>
                      {subject}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="field-label">Message *</span>
                <textarea
                  required
                  rows={6}
                  value={form.message}
                  onChange={(event) => setForm({ ...form, message: event.target.value })}
                  className="field resize-y"
                  placeholder="Tell us what you need help with…"
                  maxLength={2000}
                />
              </label>

              {error && <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</p>}

              <div className="flex flex-wrap items-center gap-4">
                <button type="submit" disabled={state === 'sending'} className="btn btn-primary">
                  {state === 'sending' ? 'Sending…' : 'Send message'}
                </button>
                <p className="text-[11px] text-muted">
                  By sending this form you confirm you are of legal vaping age.
                </p>
              </div>
            </form>
          )}
        </div>

        <div className="space-y-4">
          <div className="panel p-6">
            <p className="eyebrow">Direct channels</p>
            <ul className="mt-5 space-y-4">
              {channels.map(([label, value, href]) => (
                <li key={label} className="border-b border-white/6 pb-4 last:border-0 last:pb-0">
                  <p className="text-[10px] tracking-[0.18em] text-muted uppercase">{label}</p>
                  <a href={href} className="mt-1 block text-sm text-cream hover:text-mint">
                    {value || '—'}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="panel p-6">
            <p className="eyebrow">Head office</p>
            <p className="mt-4 text-sm leading-relaxed text-cream">{setting(settings, 'contact.address', 'London')}</p>
            <p className="mt-3 text-sm text-muted">{setting(settings, 'contact.hours', '')}</p>
          </div>

          <div className="panel p-6">
            <p className="eyebrow">Before you write</p>
            <ul className="mt-4 space-y-3 text-sm text-muted">
              {[
                'We cannot advise on medical conditions — please consult a healthcare professional.',
                'Stock levels vary by store; call ahead for a specific device.',
                'We do not sell or ship products online.',
              ].map((item) => (
                <li key={item} className="flex gap-3">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-mint" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
