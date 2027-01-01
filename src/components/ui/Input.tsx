import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { cx } from './cx';

const FIELD = 'w-full min-w-0 rounded-[14px] border border-[#dfe6df] bg-white px-4 py-3.5 text-[14px] text-ink placeholder:text-muted-soft outline-none transition-colors focus:border-[#9ab99f]';

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(FIELD, className)} {...rest} />;
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(FIELD, 'resize-none', className)} {...rest} />;
}
