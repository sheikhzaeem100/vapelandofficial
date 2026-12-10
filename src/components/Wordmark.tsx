export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-mint/12 ring-1 ring-mint/35">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 4h3.2l3.8 9.4L15.8 4H19l-5.2 12.6a2.6 2.6 0 0 1-4.8 0L5 4Z" fill="#5CF2C0" />
          <circle cx="12" cy="20.4" r="1.4" fill="#8B7BFF" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-[17px] font-semibold tracking-[0.16em] text-cream">VAPELAND</span>
        <span className="mt-1 text-[9px] tracking-[0.34em] text-muted uppercase">Est. 2019</span>
      </span>
    </span>
  );
}
