'use client';

/* eslint-disable @next/next/no-img-element -- static export: small local WebP files */
import { useState } from 'react';
import { garmentPhoto, garmentSrc, type GarmentSide } from '@/data/garments';
import { COLOUR_HEX, type ColourId } from '@/data/profileOptions';

const HANGER = 'M12 6a2 2 0 1 1 2 2c-1 .4-2 1-2 2.2v.8l8 5.2a1 1 0 0 1-.6 1.8H4.6a1 1 0 0 1-.6-1.8l8-5.2';

/**
 * A garment as a picture: the user's own photo if there is one, else an example photo of that kind.
 * When the example is in another colour it is shown without colour and the swatch tells the real one.
 */
export function GarmentPhoto({
  catalog,
  colour,
  side = 'all',
  ownUrl,
  alt = '',
  swatch = true,
  onOwnFailed,
  className = 'h-16 w-16',
}: {
  catalog: string;
  colour?: string;
  side?: GarmentSide;
  ownUrl?: string;
  /** Empty when the name stands next to the picture. */
  alt?: string;
  swatch?: boolean;
  /** The user's own photo is in a format this browser can't show; the example stands in for it. */
  onOwnFailed?: () => void;
  className?: string;
}) {
  const [failed, setFailed] = useState<string>();
  const match = garmentPhoto(catalog, colour, side);
  const hex = colour ? COLOUR_HEX[colour as ColourId] : undefined;
  const own = ownUrl && failed !== ownUrl ? ownUrl : undefined;
  const example = match ? garmentSrc(match.image) : undefined;
  const src = own ?? (example !== failed ? example : undefined);
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-xl bg-soft ${className}`} data-photo={own ? 'own' : src ? 'example' : 'none'}>
      {src ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => {
            setFailed(src);
            if (own) onOwnFailed?.();
          }}
          className={`h-full w-full object-cover ${!own && match && !match.colourMatches ? 'grayscale' : ''}`}
        />
      ) : (
        <span role={alt ? 'img' : undefined} aria-label={alt || undefined} className="flex h-full w-full items-center justify-center text-accent">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-1/2 max-h-8 w-1/2 max-w-8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
            <path d={HANGER} />
          </svg>
        </span>
      )}
      {swatch && hex && !own ? (
        <span aria-hidden="true" className="absolute right-1 bottom-1 h-4 w-4 rounded-full border-2 border-white shadow-sm" style={{ background: hex }} />
      ) : null}
    </span>
  );
}
