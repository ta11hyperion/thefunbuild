// A small line-icon set drawn for the interface: one stroke weight, round joins, 24-unit grid. Inline SVG so icons are
// crisp at every size and need no runtime request (the Pascal page's strict CSP allows no third-party assets).
import type { ReactNode, SVGProps } from 'react';

export const ICON_NAMES = [
  'overview',
  'chat',
  'vision',
  'studio',
  'gallery',
  'styles',
  'journal',
  'architects',
  'plus',
  'search',
  'sparkle',
  'arrowUpRight',
  'arrowRight',
  'chevronDown',
  'chevronRight',
  'user',
  'signOut',
  'menu',
  'close',
  'home',
  'sun',
  'leaf',
  'compass',
  'check',
  'bookmark',
  'trend',
  'help',
  'cube',
  'play',
] as const;
export type IconName = (typeof ICON_NAMES)[number];

const PATHS: Record<IconName, ReactNode> = {
  cube: (
    <>
      <path d="M12 3.2 19.8 7.6v8.8L12 20.8l-7.8-4.4V7.6Z" />
      <path d="M4.2 7.6 12 12l7.8-4.4M12 12v8.8" />
    </>
  ),
  play: (
    <>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M10.2 8.7v6.6l5.1-3.3Z" />
    </>
  ),
  overview: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
    </>
  ),
  chat: <path d="M4 7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v6.5a3 3 0 0 1-3 3h-6.2L6.5 20v-3.6A3 3 0 0 1 4 13.5V7Z" />,
  vision: <path d="M12 3.5 14.6 9.4 20.5 12l-5.9 2.6L12 20.5l-2.6-5.9L3.5 12l5.9-2.6Z" />,
  studio: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="2.5" />
      <path d="M3.5 12h8.5V3.5M12 12v8.5M12 16.2h8.5" />
    </>
  ),
  gallery: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <path d="m3.5 16.5 4.6-4.6 3.9 3.9 2.8-2.8 5.7 5.7" />
      <circle cx="15.8" cy="9" r="1.4" />
    </>
  ),
  styles: (
    <>
      <circle cx="8" cy="8" r="4.3" />
      <rect x="12.7" y="12.7" width="7.8" height="7.8" rx="1.6" />
      <path d="M15.6 3.7 20.4 11h-9.6Z" />
    </>
  ),
  journal: (
    <>
      <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H10a2.5 2.5 0 0 1 2 1v14.5A2.5 2.5 0 0 0 10 18.5H4Z" />
      <path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H14a2.5 2.5 0 0 0-2 1v14.5a2.5 2.5 0 0 1 2-1h6Z" />
    </>
  ),
  architects: (
    <>
      <circle cx="9" cy="8" r="3.4" />
      <path d="M3.5 19.5a5.5 5.5 0 0 1 11 0" />
      <circle cx="17" cy="9.6" r="2.4" />
      <path d="M15.3 19.5a4.4 4.4 0 0 1 5.2-4.3" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.3" />
      <path d="m20 20-4.3-4.3" />
    </>
  ),
  sparkle: <path d="M12 3.5c.6 4.4 2.8 6.6 7.3 7.3-4.5.6-6.7 2.9-7.3 7.3-.6-4.4-2.8-6.7-7.3-7.3 4.5-.7 6.7-2.9 7.3-7.3Z" />,
  arrowUpRight: <path d="M7 17 17 7M8.5 7H17v8.5" />,
  arrowRight: <path d="M4.5 12h15M13 5.5l6.5 6.5-6.5 6.5" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  chevronRight: <path d="m9 6 6 6-6 6" />,
  user: (
    <>
      <circle cx="12" cy="8" r="3.8" />
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
    </>
  ),
  signOut: (
    <>
      <path d="M10 4H6.5A2.5 2.5 0 0 0 4 6.5v11A2.5 2.5 0 0 0 6.5 20H10" />
      <path d="m14.5 8 4 4-4 4M18.5 12H9.5" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  home: (
    <>
      <path d="M4 11.2 12 4.5l8 6.7" />
      <path d="M6.2 10v9.5h11.6V10" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
    </>
  ),
  leaf: (
    <>
      <path d="M5 19c0-8 4.5-13 14-14-.5 9.5-5.5 14-13.5 14H5Z" />
      <path d="M5 19c3-4 6-7 9-9" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m15.5 8.5-2.2 5-5 2.2 2.2-5Z" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  bookmark: <path d="M6.5 4.5h11v15.5L12 16l-5.5 4Z" />,
  trend: (
    <>
      <path d="M3.5 17.5 9.5 11l4 4 7-7.5" />
      <path d="M15.5 7.5h5v5" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2 1-1.2 1.9M12 17h.01" />
    </>
  ),
};

export type IconProps = SVGProps<SVGSVGElement> & {
  name: IconName;
  /** Pixel size; defaults to 18. */
  size?: number;
  /** Stroke width; defaults to 1.7. */
  weight?: number;
};

export function Icon({ name, size = 18, weight = 1.7, ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={weight}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {PATHS[name]}
    </svg>
  );
}
