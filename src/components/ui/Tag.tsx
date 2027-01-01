import type { HTMLAttributes } from 'react';
import { cx } from './cx';

export type TagTone = 'sage' | 'amber' | 'lilac' | 'slate';

const TONE: Record<TagTone, string> = {
  sage: 'bg-[#eff3ed] text-[#58705f]',
  amber: 'bg-[#f9ede5] text-[#ac7357]',
  lilac: 'bg-[#eeedf7] text-[#8473a7]',
  slate: 'bg-[#eff3f3] text-[#627475]',
};

export function Tag({ tone = 'sage', className, ...rest }: HTMLAttributes<HTMLSpanElement> & { tone?: TagTone }) {
  return (
    <span
      className={cx('inline-flex items-center gap-[7px] rounded-lg px-[11px] py-[7px] text-[11px] font-[620] leading-[1.5]', TONE[tone], className)}
      {...rest}
    />
  );
}
