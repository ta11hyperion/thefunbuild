import Image from 'next/image';
import Link from 'next/link';
import { Icon } from '@/components/ui/icons';
import type { Landing } from '@/lib/landing/contracts';
import { mediaLabel } from '@/lib/media/contracts';
import { PublicNav } from './PublicNav';

/** The landing hero, after the owner's full-width design (2026-10-26): the photograph fills the first screen, the
 *  navigation sits over it, the two-line serif headline and the buttons are centred in the sky, and four highlights
 *  run along the bottom edge on a dark fade. On phones the highlights become a two-column grid under the buttons. */
export function Hero({ hero, nav }: { hero: Landing['hero']; nav: Landing['nav'] }) {
  const label = mediaLabel(hero.media.kind);
  return (
    <section data-testid="hero" className="relative isolate flex min-h-[max(680px,100svh)] flex-col overflow-hidden bg-[#1c2235] text-white">
      <Image src={hero.media.src} alt={hero.media.alt} fill priority sizes="100vw" className="-z-10 object-cover" style={{ objectPosition: '50% 62%' }} />
      {/* Shade: a little at the top for the navigation, more at the bottom for the highlights. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{ background: 'linear-gradient(180deg, rgba(18,24,44,.5) 0%, rgba(18,24,44,.12) 22%, rgba(18,24,44,0) 42%, rgba(10,12,18,0) 66%, rgba(10,12,18,.78) 90%, rgba(10,12,18,.9) 100%)' }}
      />
      <PublicNav nav={nav} />
      {label ? (
        <span className="pointer-events-none absolute right-[5vw] top-[96px] rounded-md bg-black/25 px-2 py-1 text-[10px] font-[650] uppercase tracking-[0.12em] text-white/80 backdrop-blur-sm">
          {label}
        </span>
      ) : null}

      <div data-testid="hero-copy" className="mx-auto w-full max-w-[1280px] px-[5vw] pt-[clamp(120px,14vh,150px)] text-center">
        <h1 className="m-0 font-display text-[clamp(36px,4.25vw,78px)] font-normal leading-[1.12] tracking-[-0.02em] [text-shadow:0_2px_24px_rgba(10,14,30,.35)]">
          {hero.headline.map((line) => (
            <span key={line} className="block md:whitespace-nowrap">
              {line}
            </span>
          ))}
        </h1>
        <p className="mx-auto mb-0 mt-[clamp(18px,2.8vh,30px)] max-w-[640px] text-[clamp(16px,1.25vw,21px)] font-light leading-[1.55] text-white/90 [text-shadow:0_1px_12px_rgba(10,14,30,.45)]">
          {hero.body.map((line, index) => (
            <span key={line}>
              {index > 0 ? <br className="hidden md:block" /> : null}
              {index > 0 ? <span className="md:hidden"> </span> : null}
              {line}
            </span>
          ))}
        </p>
        <div className="mt-[clamp(24px,4vh,40px)] flex flex-wrap items-center justify-center gap-4">
          <Link
            href={hero.primary.href}
            className="inline-flex h-[58px] items-center gap-3 rounded-[16px] bg-[#f8ebdd] px-9 text-[19px] font-semibold text-[#1f2430] shadow-[0_10px_30px_rgba(0,0,0,.25)] hover:bg-white"
          >
            {hero.primary.label}
            <Icon name="arrowRight" size={20} weight={2} />
          </Link>
          <a
            href={hero.secondary.href}
            className="inline-flex h-[58px] items-center gap-3 rounded-[16px] border border-white/60 bg-white/[.06] px-8 text-[17px] text-white backdrop-blur-[2px] hover:bg-white/15"
          >
            <Icon name="play" size={26} weight={1.4} />
            {hero.secondary.label}
          </a>
        </div>
      </div>

      <ul data-testid="hero-highlights" className="m-0 mt-auto grid list-none grid-cols-2 gap-x-4 gap-y-5 px-[5vw] pb-7 pt-14 lg:grid-cols-4 lg:gap-0 lg:pb-10">
        {hero.highlights.map((item, index) => (
          <li key={item.title} className={`flex items-center gap-3 sm:gap-4 lg:justify-center lg:px-4 ${index > 0 ? 'lg:border-l lg:border-white/20' : ''}`}>
            <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/35 bg-white/[.04] sm:h-[60px] sm:w-[60px]">
              <Icon name={item.icon} size={22} weight={1.5} />
            </span>
            <span className="min-w-0">
              <span className="block text-[14px] font-medium leading-snug sm:text-[17px]">{item.title}</span>
              <span className="hidden text-[15px] leading-snug text-white/75 sm:block">{item.body}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
