import type { HTMLAttributes } from 'react';
import { cx } from './cx';
import { Icon, type IconName } from './icons';

/** The 42px soft square that holds an icon on cards and doors. */
export function IconBox({ name, className, size = 20, ...rest }: HTMLAttributes<HTMLDivElement> & { name: IconName; size?: number }) {
  return (
    <div className={cx('flex h-[42px] w-[42px] items-center justify-center rounded-[13px] bg-[#edf1eb] text-[#405b4b]', className)} {...rest}>
      <Icon name={name} size={size} />
    </div>
  );
}
