import { Link } from 'react-router-dom';
import { setting, useSite } from '../lib/site';
import { Wordmark } from './Wordmark';

const COLUMNS = [
  {
    title: 'Explore',
    links: [
      { to: '/products', label: 'Product catalogue' },
      { to: '/brands', label: 'Brands' },
      { to: '/stores', label: 'Store locations' },
      { to: '/about', label: 'About VAPELAND' },
    ],
  },
  {
    title: 'Information',
    links: [
      { to: '/faqs', label: 'Frequently asked questions' },
      { to: '/contact', label: 'Contact us' },
      { to: '/privacy', label: 'Privacy policy' },
      { to: '/terms', label: 'Terms & conditions' },
    ],
  },
];

export function SiteFooter() {
  const { settings } = useSite();
  const socials = [
    { key: 'social.instagram', label: 'Instagram' },
    { key: 'social.tiktok', label: 'TikTok' },
    { key: 'social.x', label: 'X' },
    { key: 'social.youtube', label: 'YouTube' },
  ].filter((social) => setting(settings, social.key));

  return (
    <footer className="relative mt-24 border-t border-white/8 bg-coal">
      <div className="container-xl grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Wordmark />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted">
            {setting(settings, 'site.description', 'Premium vapour retail, documented properly.')}
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {socials.map((social) => (
              <a
                key={social.key}
                href={setting(settings, social.key)}
                target="_blank"
                rel="noreferrer noopener"
                className="chip hover:border-mint/50 hover:text-mint"
              >
                {social.label}
              </a>
            ))}
          </div>
        </div>

        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="text-[11px] font-semibold tracking-[0.24em] text-cream uppercase">{column.title}</h2>
            <ul className="mt-5 space-y-3">
              {column.links.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="text-sm text-muted transition-colors hover:text-mint">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div>
          <h2 className="text-[11px] font-semibold tracking-[0.24em] text-cream uppercase">Head office</h2>
          <address className="mt-5 space-y-3 text-sm text-muted not-italic">
            <p className="leading-relaxed">{setting(settings, 'contact.address')}</p>
            <p>
              <a href={`mailto:${setting(settings, 'contact.email')}`} className="hover:text-mint">
                {setting(settings, 'contact.email')}
              </a>
            </p>
            <p>
              <a href={`tel:${setting(settings, 'contact.phone').replace(/\s/g, '')}`} className="hover:text-mint">
                {setting(settings, 'contact.phone')}
              </a>
            </p>
            <p className="text-xs text-muted/80">{setting(settings, 'contact.hours')}</p>
          </address>
        </div>
      </div>

      <div className="container-xl">
        <div className="hairline" />
      </div>

      <div className="container-xl flex flex-col gap-5 py-8 text-xs text-muted md:flex-row md:items-center md:justify-between">
        <p className="max-w-2xl leading-relaxed">{setting(settings, 'footer.note')}</p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className="rounded-full border border-mint/30 bg-mint/8 px-3 py-1 text-[10px] font-semibold tracking-[0.18em] text-mint uppercase">
            18+ only
          </span>
          <Link to="/admin" className="hover:text-cream">
            Staff dashboard
          </Link>
          <span>{setting(settings, 'footer.legal')}</span>
        </div>
      </div>
    </footer>
  );
}
