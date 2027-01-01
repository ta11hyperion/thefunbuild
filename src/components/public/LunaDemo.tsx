'use client';

// The "Meet Luna" demonstration: a short conversation plays once it scrolls into view, and the Living Vision forms
// beside it, one item per Luna reply. Built from the same shapes the real chat will use in phase 2.
import { useEffect, useRef, useState } from 'react';
import { LunaSymbol } from '@/components/ui/Avatar';
import { Tag } from '@/components/ui/Tag';
import { Icon } from '@/components/ui/icons';
import { cx } from '@/components/ui/cx';
import type { Landing } from '@/lib/landing/contracts';
import { PUBLIC_COPY } from './copy';

type Props = { conversation: Landing['meetLuna']['conversation']; vision: Landing['meetLuna']['vision']; note: string };

export function LunaDemo({ conversation, vision, note }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const total = conversation.length;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const instant = typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (instant) {
      const id = window.setTimeout(() => setStep(total), 0);
      return () => window.clearTimeout(id);
    }
    let timers: number[] = [];
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      timers = conversation.map((_, index) => window.setTimeout(() => setStep(index + 1), 500 + index * 1400));
    }, { threshold: 0.35 });
    observer.observe(el);
    return () => {
      observer.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [conversation, total]);

  // One vision item appears per Luna reply; the rest once the conversation has finished.
  const lunaReplies = conversation.slice(0, step).filter((m) => m.role === 'luna').length;
  const visibleVision = step >= total ? vision.length : Math.min(vision.length, lunaReplies * 2);

  return (
    <div ref={ref} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]" data-testid="luna-demo">
      <div className="rounded-card border border-line-soft bg-white p-6 shadow-card sm:p-7" role="log" aria-label={PUBLIC_COPY.conversationLabel} aria-live="polite">
        <div className="mb-5 flex items-center gap-3 border-b border-line pb-4">
          <LunaSymbol size={40} />
          <div>
            <div className="text-[13px] font-[650] text-ink">Luna</div>
            <div className="text-[11px] text-muted-strong">Your architectural collaborator</div>
          </div>
          <Tag className="ml-auto">{note}</Tag>
        </div>
        <ol className="m-0 flex list-none flex-col gap-4 p-0">
          {conversation.map((message, index) => {
            const shown = index < step;
            const luna = message.role === 'luna';
            return (
              <li
                key={index}
                className={cx('flex transition-[opacity,transform] duration-500', luna ? 'justify-start' : 'justify-end', shown ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0')}
                aria-hidden={!shown}
              >
                <div className={cx('max-w-[85%] rounded-[20px] px-[19px] py-[15px] text-[14px] leading-[1.75]', luna ? 'border border-[#edf0ec] bg-white text-ink' : 'bg-[#e3eee6] text-ink')}>
                  {luna ? <div className="mb-1 text-[11px] font-[650] text-muted-strong">{PUBLIC_COPY.lunaName}</div> : null}
                  {message.text}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      <aside className="rounded-card border border-[#e7ebe5] bg-panel p-[22px]" aria-label={PUBLIC_COPY.visionLabel}>
        <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.18em] text-overline">Living Vision</div>
        <div className="mb-4 font-display text-[22px] leading-[1.2] text-ink">Your home, taking shape.</div>
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {vision.map((item, index) => {
            const shown = index < visibleVision;
            return (
              <li key={item.title} className={cx('rounded-[14px] border border-[#e7ebe5] bg-white px-4 py-3 transition-[opacity,transform] duration-500', shown ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0')} aria-hidden={!shown}>
                <div className="flex items-start gap-2">
                  <Icon name="check" size={14} className="mt-1 shrink-0 text-[#6f9f7f]" />
                  <div>
                    <div className="text-[13px] font-[650] text-ink">{item.title}</div>
                    <div className="text-[11px] text-muted-strong">{item.status}</div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </aside>
    </div>
  );
}
