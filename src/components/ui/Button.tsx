// The pill button in the prototype's six finishes. Renders a link when `href` is given.
import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from './cx';
import { Icon } from './icons';

export type ButtonVariant = 'ink' | 'white' | 'soft' | 'outline' | 'copper' | 'on-image' | 'ghost';
export type ButtonSize = 'md' | 'sm';

const VARIANT: Record<ButtonVariant, string> = {
  ink: 'bg-ink text-white hover:bg-accent-hover',
  white: 'bg-white text-ink hover:bg-soft',
  soft: 'bg-soft text-ink hover:bg-sage-deep',
  outline: 'bg-transparent text-ink border border-line-strong hover:bg-white',
  copper: 'bg-clay-deep text-white hover:bg-clay',
  'on-image': 'bg-white/92 text-ink hover:bg-white',
  ghost: 'bg-transparent text-ink hover:bg-soft',
};

// The prototype's `.btn`: padding 14px 22px, 13px at weight 650, gap 12px, line-height inherited (1.5), so a button
// stands 48px tall; `.btn.sm`: padding 10px 16px, 12px, 40px tall.
const SIZE: Record<ButtonSize, string> = {
  md: 'px-[22px] py-[14px] text-[13px] gap-3',
  sm: 'px-4 py-[10px] text-[12px] gap-3',
};

type Common = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Appends the prototype's ↗ arrow. */
  arrow?: boolean;
  className?: string;
  children: ReactNode;
};

export type ButtonProps = Common &
  (({ href: string } & Omit<React.ComponentProps<typeof Link>, 'href' | 'className' | 'children'>) |
    ({ href?: undefined } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'>));

export function Button(props: ButtonProps) {
  const { variant = 'ink', size = 'md', arrow = false, className, children, ...rest } = props;
  const classes = cx(
    'inline-flex items-center justify-center rounded-full font-[650] leading-[1.5] whitespace-nowrap transition-[background-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-50',
    VARIANT[variant],
    SIZE[size],
    className,
  );
  const content = (
    <>
      <span>{children}</span>
      {arrow ? <Icon name="arrowUpRight" size={size === 'sm' ? 13 : 15} weight={2} /> : null}
    </>
  );
  if ('href' in rest && typeof rest.href === 'string') {
    const { href, ...linkRest } = rest as { href: string } & Record<string, unknown>;
    return (
      <Link href={href} className={classes} {...linkRest}>
        {content}
      </Link>
    );
  }
  const { type = 'button', ...buttonRest } = rest as ButtonHTMLAttributes<HTMLButtonElement>;
  return (
    <button type={type} className={classes} {...buttonRest}>
      {content}
    </button>
  );
}
