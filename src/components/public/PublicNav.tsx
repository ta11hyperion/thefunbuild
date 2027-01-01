import Link from 'next/link';
import type { Landing } from '@/lib/landing/contracts';

/** The landing hero's navigation (owner's design, 2026-10-26): white over the photograph. The brand is the copper
 *  asterisk and the serif name in capitals; links centred; "Sign in" outlined, "Get started" a cream pill. Below
 *  768px the links fold away, and below 640px "Sign in" does too. */
export function PublicNav({ nav }: { nav: Landing['nav'] }) {
  return (
    <div data-testid="public-nav" className="absolute inset-x-0 top-0 z-10 flex h-[84px] items-center justify-between gap-6 px-[5vw] text-white">
      <Link href="/" aria-label="The Fun Build, home" className="flex shrink-0 items-center gap-3">
        <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" className="text-[#e58a5f]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M12 2.5v19M2.5 12h19M5.3 5.3l13.4 13.4M18.7 5.3 5.3 18.7" />
        </svg>
        <span className="font-display text-[20px] uppercase leading-none tracking-[0.1em] sm:text-[27px]">The Fun Build</span>
      </Link>
      <nav aria-label="Landing" className="hidden items-center gap-[clamp(20px,3vw,52px)] text-[15px] md:flex">
        {nav.links.map((link) => (
          <a key={link.href} href={link.href} className="py-1 text-white/95 hover:text-white hover:underline hover:underline-offset-4">
            {link.label}
          </a>
        ))}
      </nav>
      <div className="flex shrink-0 items-center gap-3">
        <Link href={nav.signIn.href} className="hidden h-11 items-center rounded-[12px] border border-white/55 px-6 text-[15px] text-white hover:bg-white/10 sm:inline-flex">
          {nav.signIn.label}
        </Link>
        <Link href={nav.start.href} className="inline-flex h-11 items-center rounded-[12px] bg-[#f8ebdd] px-6 text-[14px] font-medium text-[#1f2430] shadow-sm hover:bg-white">
          {nav.start.label}
        </Link>
      </div>
    </div>
  );
}
