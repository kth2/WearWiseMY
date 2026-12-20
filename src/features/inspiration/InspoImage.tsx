'use client';

/* eslint-disable @next/next/no-img-element -- static export: small local WebP files with an SVG fallback */
import { useState } from 'react';
import { fallbackSrc, imageSrc, type InspirationImage, type Region } from '@/data/inspiration';

/** A library photo. If it can't load (offline and not cached yet), the region's fallback image is shown. */
export function InspoImage({ image, alt, className, eager }: { image: InspirationImage; alt: string; className?: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  return (
    <img
      src={failed ? fallbackSrc(image.region) : imageSrc(image)}
      alt={alt}
      width={image.width}
      height={image.height}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
      data-fallback={failed ? 'true' : undefined}
      className={className}
    />
  );
}

/** Shown where a style has no photo for the chosen side: the region's drawing, never a photo of the other side. */
export function FallbackCover({ region, alt, className }: { region: Region; alt: string; className?: string }) {
  return <img src={fallbackSrc(region)} alt={alt} loading="lazy" decoding="async" data-fallback="none" className={className} />;
}
