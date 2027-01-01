import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx, omit } from './cx';

export type PillProps = {
  active?: boolean;
  /** A dot before the label (the prototype's status pills). */
  dot?: boolean;
  className?: string;
  children: ReactNode;
} & (
  | ({ as?: 'button' } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'>)
  | { as: 'span' }
);

// The prototype's `.pill`: padding 8px 12px, 12px at weight 650, gap 6px, line-height inherited (1.5).
const BASE =
  'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-2 text-[12px] font-[650] leading-[1.5] transition-colors duration-200';

export function Pill(props: PillProps) {
  const { active = false, dot = false, className, children } = props;
  const classes = cx(
    BASE,
    // The prototype's `.pill.active` is #243e31 (one step from the button's accent).
    active ? 'border-[#243e31] bg-[#243e31] text-white' : 'border-line bg-white text-sage-text hover:bg-soft',
    className,
  );
  const inner = (
    <>
      {dot ? <span aria-hidden="true" className={cx('h-2 w-2 rounded-full', active ? 'bg-white/80' : 'bg-[#6f9f7f]')} /> : null}
      {children}
    </>
  );
  if (props.as === 'span') return <span className={classes}>{inner}</span>;
  const { type = 'button', ...rest } = omit(props, ['as', 'active', 'dot', 'className', 'children']);
  return (
    <button type={type} className={classes} aria-pressed={active} {...rest}>
      {inner}
    </button>
  );
}
