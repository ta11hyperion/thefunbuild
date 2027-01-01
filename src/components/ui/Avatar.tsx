import { cx } from './cx';

export type AvatarProps = {
  /** The person's display name; the initial is drawn from it. */
  name: string;
  size?: number;
  className?: string;
};

/** A warm initial disc for people. Luna has her own symbol (LunaSymbol). */
export function Avatar({ name, size = 35, className }: AvatarProps) {
  const initial = name.trim().charAt(0).toUpperCase() || '?';
  return (
    <span
      role="img"
      aria-label={name}
      className={cx('inline-flex shrink-0 items-center justify-center rounded-full bg-[#d9b6a0] font-display text-[#553622]', className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.49) }}
    >
      {initial}
    </span>
  );
}

/** Luna's abstract symbol: a warm-to-forest gradient disc, never a face. A className with width and height classes
 *  overrides the pixel size (responsive sizes). */
export function LunaSymbol({ size = 49, className }: { size?: number; className?: string }) {
  const sized = className ? /\b(h-|w-)/.test(className) : false;
  return (
    <span
      role="img"
      aria-label="Luna"
      className={cx('inline-block shrink-0 rounded-full', className)}
      style={{
        ...(sized ? {} : { width: size, height: size }),
        background: 'radial-gradient(circle at 28% 20%, #fff2d5, #d8c3a8 20%, #799988 53%, #213f34 80%)',
        boxShadow: 'inset 0 0 15px rgba(255,255,255,0.46)',
      }}
    />
  );
}
