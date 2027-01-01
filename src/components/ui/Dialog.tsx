'use client';
// The prototype's modal as a native <dialog> opened with showModal(): focus stays inside, Escape closes it, a click on
// the backdrop closes it. The page keeps whether it is open; the dialog follows.
import { useEffect, useRef, type ReactNode } from 'react';
import { cx } from '@/components/ui/cx';

export function Dialog({ open, onClose, title, sub, children, className, testId, keepMounted = false }: {
  open: boolean;
  onClose: () => void;
  title: string;
  sub?: string;
  children: ReactNode;
  /** A class for the dialog's width. */
  className?: string;
  testId?: string;
  /** Keep the content while closed, only hidden. */
  keepMounted?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Where the platform has no modal dialogs (an older browser, a test DOM), it opens as a plain one.
    if (open && !el.open) { if (typeof el.showModal === 'function') el.showModal(); else el.setAttribute('open', ''); }
    if (!open && el.open) { if (typeof el.close === 'function') el.close(); else el.removeAttribute('open'); }
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={cx('s-modal', className)}
      aria-label={title}
      data-testid={testId}
      onClose={onClose}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <header className="s-modal-top">
        <h2>{title}{sub ? <span className="s-modal-sub">{sub}</span> : null}</h2>
        <button type="button" className="s-modal-close" onClick={onClose} aria-label="Close dialog">×</button>
      </header>
      <div className="s-modal-body">{open || keepMounted ? children : null}</div>
    </dialog>
  );
}
