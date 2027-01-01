import Link from 'next/link';
import { cx } from './cx';

export type WordmarkProps = {
  /** The small caps line under the name. */
  tagline?: string;
  href?: string;
  /** 'light' for use over dark imagery. */
  tone?: 'ink' | 'light';
  /** Name size in pixels; ignored when `nameClassName` sets the size responsively. */
  size?: number;
  /** Hide the tagline (the compact rail). */
  compact?: boolean;
  className?: string;
  /** Responsive overrides, e.g. "text-[16px] rail:text-[23px]". */
  nameClassName?: string;
  /** Responsive overrides, e.g. "hidden rail:block". */
  taglineClassName?: string;
  /** Render as a block (the sidebar brand) instead of inline-block (navigation bars). */
  block?: boolean;
};

/** The lowercase serif wordmark with its caps tagline, exactly as the prototype's `.brand`:
 *  Georgia, letter-spacing -0.045em, line-height inherited (1.5); the tagline 10px/1 Inter at weight 550,
 *  letter-spacing 0.24em, uppercase, -2px above, 70% opacity. */
export function Wordmark({
  tagline = 'design, together',
  href = '/',
  tone = 'ink',
  size = 23,
  compact = false,
  className,
  nameClassName,
  taglineClassName,
  block = false,
}: WordmarkProps) {
  return (
    <Link href={href} className={cx(block ? 'block' : 'inline-block', tone === 'light' ? 'text-white' : 'text-ink', className)} aria-label="The Fun Build, home">
      <span className={cx('block font-display leading-[1.5] tracking-[-0.045em]', nameClassName)} style={nameClassName ? undefined : { fontSize: size }}>
        the fun build
      </span>
      {compact ? null : (
        <span
          className={cx('-mt-0.5 block text-[10px] font-[550] uppercase leading-[10px] tracking-[0.24em] opacity-70', taglineClassName)}
          style={{ fontFamily: 'Inter, Arial, sans-serif' }}
        >
          {tagline}
        </span>
      )}
    </Link>
  );
}
