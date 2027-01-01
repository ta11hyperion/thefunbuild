import type { HTMLAttributes } from 'react';
import { cx } from './cx';

export type CardProps = HTMLAttributes<HTMLDivElement> & {
  /** Lifts with the floating shadow on hover (the prototype's quick cards, tiles and articles). */
  interactive?: boolean;
  /** Padding preset; 'none' for cards that place their own picture edge to edge. */
  padding?: 'none' | 'sm' | 'md' | 'lg';
};

const PADDING = { none: '', sm: 'p-[17px]', md: 'p-[25px] sm:p-[26px]', lg: 'p-[33px]' } as const;

export function Card({ interactive = false, padding = 'md', className, ...rest }: CardProps) {
  return (
    <div
      className={cx(
        'rounded-card border border-line-soft bg-white shadow-card',
        interactive && 'cursor-pointer transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-float',
        PADDING[padding],
        className,
      )}
      {...rest}
    />
  );
}
