import type { HTMLAttributes } from 'react';
import { cx } from './cx';

/** The 11px letter-spaced caps label that opens every section. */
export function Overline({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('text-[11px] font-bold uppercase tracking-[0.18em] text-overline', className)} {...rest} />;
}

/** An overline with the prototype's short rule before it. */
export function Eyebrow({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <Overline className={cx('flex items-center gap-3', className)} {...rest}>
      <span aria-hidden="true" className="h-px w-[26px] bg-current" />
      <span>{children}</span>
    </Overline>
  );
}
