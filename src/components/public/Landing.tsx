import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { IconBox } from '@/components/ui/IconBox';
import { Icon } from '@/components/ui/icons';
import { Overline } from '@/components/ui/Overline';
import { Picture } from '@/components/ui/Picture';
import { Pill } from '@/components/ui/Pill';
import { Wordmark } from '@/components/ui/Wordmark';
import { MODEL_CREDITS } from '@/lib/media/credits';
import { cx } from '@/components/ui/cx';
import type { Landing as LandingDoc } from '@/lib/landing/contracts';
import { Hero } from './Hero';
import { LunaDemo } from './LunaDemo';
import { Reveal } from './Reveal';
import { PUBLIC_COPY } from './copy';

// Rhythm: every section sits in a 1180px measure with 5vw gutters and 96px of air; headlines are the prototype's
// display sizes (48px sections, 35px sub-sections, 22px tiles); copy is 15px with 14px muted descriptions.
function Section({ id, children, className, bleed = false }: { id?: string; children: ReactNode; className?: string; bleed?: boolean }) {
  return (
    <section id={id} className={cx('scroll-mt-6', bleed ? '' : 'mx-auto max-w-[1180px] px-[5vw]', className)}>
      {children}
    </section>
  );
}

function SectionHead({ overline, headline, body, align = 'left', className }: { overline: string; headline: string; body?: string; align?: 'left' | 'center'; className?: string }) {
  return (
    <div className={cx('max-w-[680px]', align === 'center' && 'mx-auto text-center', className)}>
      <Overline>{overline}</Overline>
      <h2 className="mb-2 mt-[9px] font-display text-[36px] font-normal leading-[1.08] tracking-[-0.05em] text-ink sm:text-[48px]">{headline}</h2>
      {body ? <p className="my-[15px] text-[15px] leading-[1.6] text-muted">{body}</p> : null}
    </div>
  );
}

export function Landing({ data }: { data: LandingDoc }) {
  return (
    <div data-ux1="" className="h-full overflow-y-auto" data-testid="landing">
      <a href="#features" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-20 focus:rounded-full focus:bg-white focus:px-4 focus:py-2">
        {PUBLIC_COPY.skipToContent}
      </a>
      <Hero hero={data.hero} nav={data.nav} />

      {/* Four features under the hero */}
      <Section id="features" className="pt-14 sm:pt-20">
        <Reveal>
          <ul className="m-0 grid list-none gap-5 p-0 sm:grid-cols-2 lg:grid-cols-4">
            {data.features.map((feature) => (
              <li key={feature.id} className="flex gap-4">
                <IconBox name={feature.icon} className="shrink-0" />
                <div>
                  <div className="text-[14px] font-bold text-ink">{feature.title}</div>
                  <p className="mb-0 mt-1 text-[12px] leading-[1.6] text-muted">{feature.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </Reveal>
      </Section>

      {/* Meet Luna */}
      <Section id={data.meetLuna.anchor} className="py-24 sm:py-32">
        <Reveal>
          <SectionHead overline={data.meetLuna.overline} headline={data.meetLuna.headline} body={data.meetLuna.body} />
        </Reveal>
        <Reveal className="mt-10" delay={100}>
          <LunaDemo conversation={data.meetLuna.conversation} vision={data.meetLuna.vision} note={data.meetLuna.note} />
        </Reveal>
        <Reveal className="mt-10" delay={150}>
          <ul className="m-0 grid list-none gap-6 p-0 md:grid-cols-3">
            {data.meetLuna.points.map((point) => (
              <li key={point.title} className="border-t border-line pt-5">
                <div className="font-display text-[22px] leading-[1.2] text-ink">{point.title}</div>
                <p className="mb-0 mt-2 text-[13px] leading-[1.6] text-muted">{point.body}</p>
              </li>
            ))}
          </ul>
        </Reveal>
      </Section>

      {/* How it works */}
      <Section id={data.howItWorks.anchor} bleed className="bg-[#eef2ec]">
        <div className="mx-auto max-w-[1180px] px-[5vw] py-24 sm:py-32">
          <Reveal>
            <SectionHead overline={data.howItWorks.overline} headline={data.howItWorks.headline} align="center" />
          </Reveal>
          <ol className="m-0 mt-12 grid list-none gap-6 p-0 md:grid-cols-5">
            {data.howItWorks.steps.map((step, index) => (
              <Reveal as="li" key={step.number} delay={index * 90}>
                <div className="font-display text-[27px] leading-none text-[#365440]">{step.number}</div>
                <div className="mt-4 text-[14px] font-bold text-ink">{step.title}</div>
                <p className="mb-0 mt-2 text-[12px] leading-[1.6] text-muted">{step.body}</p>
              </Reveal>
            ))}
          </ol>
          <Reveal className="mt-12 text-center" delay={200}>
            <p className="mx-auto mb-0 max-w-[560px] font-display text-[22px] italic leading-[1.3] text-[#476050]">{data.howItWorks.closing}</p>
          </Reveal>
        </div>
      </Section>

      {/* Three ways, four views */}
      <Section bleed className="bg-white">
        <div className="mx-auto max-w-[1180px] px-[5vw] py-24 sm:py-32">
          <Reveal>
            <SectionHead overline={data.ways.overline} headline={data.ways.headline} />
          </Reveal>
          <ul className="m-0 mt-10 grid list-none gap-5 p-0 md:grid-cols-3">
            {data.ways.ways.map((way, index) => (
              <Reveal as="li" key={way.title} delay={index * 90}>
                <Card className="h-full bg-page" padding="md">
                  <IconBox name={way.icon} className="mb-6" />
                  <div className="font-display text-[27px] leading-[1.13] text-ink">{way.title}</div>
                  <p className="mb-0 mt-2 text-[12px] leading-[1.6] text-muted">{way.body}</p>
                </Card>
              </Reveal>
            ))}
          </ul>
          <Reveal className="mt-10 flex flex-col items-center gap-4 text-center" delay={200}>
            <div className="inline-flex gap-1 rounded-full border border-[#e6ebe4] bg-white p-1" role="group" aria-label={PUBLIC_COPY.viewsLabel}>
              {data.ways.views.map((view, index) => (
                <span key={view} className={cx('rounded-full px-[15px] py-[10px] text-[11px] font-[650]', index === 0 ? 'bg-[#263f32] text-white' : 'text-[#758378]')}>
                  {view}
                </span>
              ))}
            </div>
            <p className="mb-0 text-[15px] text-ink">{data.ways.caption}</p>
            <p className="mb-0 text-[12px] text-muted-strong">{data.ways.note}</p>
          </Reveal>
        </div>
      </Section>

      {/* Families */}
      <Section className="py-24 sm:py-32">
        <Reveal>
          <SectionHead overline={data.families.overline} headline={data.families.headline} />
        </Reveal>
        <ul className="m-0 mt-10 grid list-none gap-5 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {data.families.cards.map((card, index) => (
            <Reveal as="li" key={card.title} delay={index * 70} className={cx(index === 0 && 'sm:col-span-2 lg:col-span-1 lg:row-span-2')}>
              <Card className={cx('h-full', index === 0 && 'bg-sage')} padding="md">
                <div className="font-display text-[24px] leading-[1.17] tracking-[-0.02em] text-ink">{card.title}</div>
                <p className="mb-0 mt-3 text-[13px] leading-[1.65] text-[#5f6d64]">{card.body}</p>
              </Card>
            </Reveal>
          ))}
        </ul>
      </Section>

      {/* Promises */}
      <Section id="promises" className="pb-24 sm:pb-32">
        <Reveal>
          <div className="rounded-card bg-[#e4ece2] px-6 py-10 sm:px-12 sm:py-12">
            <SectionHead overline={data.promises.overline} headline={data.promises.headline} />
            <ul className="m-0 mt-8 grid list-none gap-x-10 gap-y-7 p-0 md:grid-cols-2">
              {data.promises.items.map((item) => (
                <li key={item.title} className="flex gap-3">
                  <Icon name="check" size={18} className="mt-1 shrink-0 text-[#365440]" />
                  <div>
                    <div className="text-[15px] font-bold text-ink">{item.title}</div>
                    <p className="mb-0 mt-1 text-[13px] leading-[1.6] text-[#4f6256]">{item.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </Section>

      {/* Audiences */}
      <Section className="pb-24 sm:pb-32">
        <Reveal>
          <SectionHead overline={data.audiences.overline} headline={data.audiences.headline} align="center" />
        </Reveal>
        <ul className="m-0 mt-10 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-5">
          {data.audiences.cards.map((card, index) => (
            <Reveal as="li" key={card.title} delay={index * 60}>
              <div className="h-full rounded-[18px] border border-line bg-white p-5">
                <div className="font-display text-[20px] leading-[1.2] text-ink">{card.title}</div>
                <p className="mb-0 mt-2 text-[12px] leading-[1.6] text-muted">{card.body}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </Section>

      {/* Handoff */}
      <Section bleed className="bg-white">
        <div className="mx-auto grid max-w-[1180px] items-center gap-10 px-[5vw] py-24 sm:py-32 lg:grid-cols-2">
          <Reveal>
            <SectionHead overline={data.handoff.overline} headline={data.handoff.headline} body={data.handoff.body} />
            <Button href={data.handoff.cta.href} size="sm" className="mt-2">
              {data.handoff.cta.label}
            </Button>
          </Reveal>
          <Reveal delay={120}>
            <Picture media={data.handoff.cover.media} className="min-h-[380px] rounded-[25px] text-white" sizes="(min-width: 1024px) 560px, 100vw">
              <div aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(90deg, rgba(19,35,28,.88), rgba(19,35,28,.1))' }} />
              <div className="relative flex min-h-[380px] flex-col justify-end p-8 sm:p-12">
                <Overline className="text-[#b9d8c5]">{data.handoff.cover.eyebrow}</Overline>
                <h3 className="my-2.5 max-w-[560px] font-display text-[30px] font-normal leading-[1.05] sm:text-[40px]">{data.handoff.cover.title}</h3>
                <p className="mb-0 text-[13px] text-[#dbe3d8]">{data.handoff.cover.body}</p>
              </div>
            </Picture>
          </Reveal>
        </div>
      </Section>

      {/* FAQ */}
      <Section id="faq" className="py-24 sm:py-32">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <Reveal>
            <SectionHead overline={data.faq.overline} headline={data.faq.headline} />
          </Reveal>
          <Reveal delay={100}>
            <div className="divide-y divide-line border-y border-line">
              {data.faq.items.map((item) => (
                <details key={item.question} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-[650] text-ink [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <Icon name="chevronDown" size={16} className="shrink-0 text-muted-strong transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mb-0 mt-3 max-w-[640px] text-[14px] leading-[1.7] text-muted">{item.answer}</p>
                </details>
              ))}
            </div>
          </Reveal>
        </div>
      </Section>

      {/* Closing band */}
      <Section className="pb-16">
        <Reveal>
          <div className="relative overflow-hidden rounded-[25px] text-white">
            <Image src={data.closing.media.src} alt="" fill sizes="(min-width: 1180px) 1180px, 100vw" className="object-cover" />
            <div aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(90deg, rgba(20,35,28,.92) 0%, rgba(20,35,28,.75) 37%, rgba(20,35,28,.25) 100%)' }} />
            <div className="relative flex min-h-[340px] flex-col justify-end px-8 py-12 sm:px-14 sm:py-16">
              <h2 className="mb-3 max-w-[560px] font-display text-[40px] font-normal leading-[1.05] tracking-[-0.04em] sm:text-[56px]">{data.closing.title}</h2>
              <p className="mb-7 max-w-[460px] text-[14px] text-[#dbe3d8]">{data.closing.body}</p>
              <div className="flex flex-wrap gap-3">
                <Button href={data.closing.primary.href} variant="white">
                  {data.closing.primary.label}
                </Button>
                <Button href={data.closing.secondary.href} variant="on-image" className="border border-white/40 bg-white/10 text-white hover:bg-white/20">
                  {data.closing.secondary.label}
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
      </Section>

      {/* Footer */}
      <footer className="border-t border-line bg-white">
        <div className="mx-auto grid max-w-[1180px] gap-10 px-[5vw] py-12 md:grid-cols-[1.2fr_repeat(3,minmax(0,1fr))]">
          <div>
            <Wordmark size={23} tagline="design, together" />
            <p className="mb-0 mt-5 max-w-[300px] text-[12px] leading-[1.6] text-muted">{data.footer.legal}</p>
          </div>
          {data.footer.columns.map((column) => (
            <div key={column.title}>
              <Overline className="mb-3">{column.title}</Overline>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {column.links.map((link) => (
                  <li key={link.href}>
                    {link.href.startsWith('#') ? (
                      <a href={link.href} className="text-[13px] text-ink hover:underline">
                        {link.label}
                      </a>
                    ) : (
                      <Link href={link.href} className="text-[13px] text-ink hover:underline">
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mx-auto max-w-[1180px] px-[5vw] pb-8" data-testid="landing-credits">
          <Overline className="mb-2">Credits</Overline>
          <p className="m-0 max-w-[820px] text-[12px] leading-[1.6] text-muted">
            The 3D houses are textured and lit with scanned materials and skies from{' '}
            <a href="https://polyhaven.com" className="text-ink hover:underline" target="_blank" rel="noreferrer">Poly Haven</a>, shared under{' '}
            <a href="https://creativecommons.org/publicdomain/zero/1.0/" className="text-ink hover:underline" target="_blank" rel="noreferrer">CC0</a>. With thanks to:
          </p>
          <ul className="m-0 mt-2 grid list-none gap-x-6 gap-y-1 p-0 text-[12px] leading-[1.5] text-muted sm:grid-cols-2">
            {MODEL_CREDITS.map((cr) => (
              <li key={cr.url}>
                <a href={cr.url} className="text-ink hover:underline" target="_blank" rel="noreferrer">{cr.name}</a> by {cr.authors} <span className="text-muted-soft">({cr.use})</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="mx-auto flex max-w-[1180px] items-center justify-between px-[5vw] pb-8 text-[11px] text-muted-soft">
          <span>{data.footer.copyright}</span>
          <Pill as="span" dot>
            Preview
          </Pill>
        </div>
      </footer>
    </div>
  );
}
