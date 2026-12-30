'use client';

/* eslint-disable @next/next/no-img-element -- static export: small local WebP files with an SVG fallback */
import { useState } from 'react';
import { fallbackSrc, imageSrc, smallImageSrc, type InspirationImage, type Region } from '@/data/inspiration';

/**
 * A library photo; `small` is for lists and grids, where the full size would only cost data.
 * If it can't load (offline and not cached yet), the other size is tried, then the region's fallback image.
 */
export function InspoImage({ image, alt, className, eager, small }: { image: InspirationImage; alt: string; className?: string; eager?: boolean; small?: boolean }) {
  const [tries, setTries] = useState(0);
  const sources = small ? [smallImageSrc(image), imageSrc(image)] : [imageSrc(image), smallImageSrc(image)];
  const failed = tries >= sources.length;
  return (
    <img
      src={sources[tries] ?? fallbackSrc(image.region)}
      alt={alt}
      width={image.width}
      height={image.height}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setTries((n) => Math.min(n + 1, sources.length))}
      data-fallback={failed ? 'true' : undefined}
      className={className}
    />
  );
}

/** Shown where a style has no photo for the chosen side: the region's drawing, never a photo of the other side. */
export function FallbackCover({ region, alt, className }: { region: Region; alt: string; className?: string }) {
  return <img src={fallbackSrc(region)} alt={alt} loading="lazy" decoding="async" data-fallback="none" className={className} />;
}
