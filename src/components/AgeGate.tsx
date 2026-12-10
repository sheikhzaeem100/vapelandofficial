import { useEffect, useState } from 'react';
import { setting, useSite } from '../lib/site';
import { Wordmark } from './Wordmark';

const STORAGE_KEY = 'vapeland:age-confirmed';

/**
 * Informational age notice. VAPELAND publishes product information only for
 * adults of legal vaping age, so entry requires an explicit confirmation.
 */
export function AgeGate() {
  const { settings } = useSite();
  const [confirmed, setConfirmed] = useState(true);
  const [declined, setDeclined] = useState(false);

  useEffect(() => {
    try {
      setConfirmed(window.localStorage.getItem(STORAGE_KEY) === '1');
    } catch {
      setConfirmed(false);
    }
  }, []);

  if (confirmed) return null;

  const accept = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      /* storage unavailable — session only */
    }
    setConfirmed(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-gate-title"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/92 px-5 py-10 backdrop-blur-xl"
    >
      <div className="panel animate-fade-in relative w-full max-w-lg overflow-hidden p-8 md:p-10">
        <div className="glow-orb -top-24 -right-16 h-56 w-56 bg-mint/25" />
        <div className="glow-orb -bottom-24 -left-16 h-56 w-56 bg-violet/20" />

        <div className="relative">
          <Wordmark />
          <p className="eyebrow mt-8">Age verification</p>
          <h2 id="age-gate-title" className="mt-3 font-display text-3xl leading-tight text-cream md:text-[2.1rem]">
            {setting(settings, 'site.age_notice', 'You must be 18 or older')}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            {setting(
              settings,
              'site.age_notice_body',
              'VAPELAND publishes product information for adults of legal vaping age. Confirm your age to continue.',
            )}
          </p>

          {declined ? (
            <div className="mt-8 rounded-xl border border-white/10 bg-white/3 p-5">
              <p className="text-sm text-cream">Access is reserved for adults of legal vaping age.</p>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                This site is an informational catalogue for adult customers. Please close this window if you are under
                the legal vaping age in your country.
              </p>
            </div>
          ) : (
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={accept} className="btn btn-primary flex-1">
                I am 18 or older — enter
              </button>
              <button type="button" onClick={() => setDeclined(true)} className="btn btn-ghost flex-1">
                I am under 18
              </button>
            </div>
          )}

          <p className="mt-6 border-t border-white/8 pt-5 text-[11px] leading-relaxed text-muted/80">
            VAPELAND does not sell products online. This catalogue exists so adult customers can arrive at a store
            already informed. Nicotine is an addictive substance.
          </p>
        </div>
      </div>
    </div>
  );
}
