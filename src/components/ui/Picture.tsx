// A picture with its provenance. Concept imagery and placeholders carry a small label on the image itself, so a
// render is never mistaken for a view of the family's actual design. Engine views carry no label.
import Image from 'next/image';
import type { CSSProperties, ReactNode } from 'react';
import { mediaLabel, type MediaRecord } from '@/lib/media/contracts';
import { cx } from './cx';

export type PictureProps = {
  media: MediaRecord;
  /** The box the picture fills; give it a height or aspect ratio through className. */
  className?: string;
  style?: CSSProperties;
  /** The `sizes` hint for responsive loading. */
  sizes?: string;
  priority?: boolean;
  /** 'corner' (default) shows the provenance label bottom-left; 'credit' adds the photographer and licence (licensed
   *  photography must carry its credit where it is shown); 'none' hides it (use when a parent shows it). */
  label?: 'corner' | 'credit' | 'none';
  /** An overlay drawn above the image (gradients, captions). */
  children?: ReactNode;
  /** Object position, e.g. "53% center". */
  position?: string;
};

export function Picture({ media, className, style, sizes = '100vw', priority = false, label = 'corner', children, position }: PictureProps) {
  const text = mediaLabel(media.kind);
  const credit = label === 'credit' && media.kind === 'licensed' && media.attribution ? `${media.attribution}${media.license ? ` · ${media.license}` : ''}` : null;
  return (
    <div className={cx('relative overflow-hidden bg-[#e5e7df]', className)} style={style} data-media-id={media.id} data-media-kind={media.kind}>
      <Image src={media.src} alt={media.alt} fill sizes={sizes} priority={priority} className="object-cover" style={position ? { objectPosition: position } : undefined} />
      {children}
      {text && label !== 'none' ? (
        <span className="pointer-events-none absolute bottom-3 left-3 max-w-[calc(100%-24px)] truncate rounded-md bg-white/85 px-2 py-1 text-[10px] font-[650] uppercase tracking-[0.12em] text-[#58705f] backdrop-blur-sm" title={media.note} data-testid="picture-label">
          {text}
          {credit ? <span className="font-[500] normal-case tracking-normal"> · {credit}</span> : null}
        </span>
      ) : null}
    </div>
  );
}
