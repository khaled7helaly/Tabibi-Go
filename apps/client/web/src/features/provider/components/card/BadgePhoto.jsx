import Image from 'next/image';
import { canOptimizePhoto, photoSrc } from '../../lib/photo';

/** Round photo with a light ring; initials when there is no photo yet. */
export function BadgePhoto({ photoUrl, initials, sizes, priority = false }) {
  const src = photoSrc(photoUrl);
  return (
    <span className="pb-photo">
      {src ? (
        <Image src={src} alt="" fill sizes={sizes} preload={priority} unoptimized={!canOptimizePhoto(src)} className="pb-photo-img" />
      ) : (
        <span className="pb-initials" aria-hidden="true">
          {initials}
        </span>
      )}
    </span>
  );
}
