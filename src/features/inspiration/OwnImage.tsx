'use client';

/* eslint-disable @next/next/no-img-element -- pictures stored on the device, shown from blob URLs */
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { getDb } from '@/db/schema';
import { useI18n } from '@/i18n/I18nProvider';
import { useObjectUrl } from './useObjectUrl';

/** One of the user's own pictures, read from this phone. */
export function OwnImage({ photoId, alt, className }: { photoId: number; alt: string; className: string }) {
  const blob = useLiveQuery(async () => (await getDb().photos.get(photoId))?.blob, [photoId]);
  const url = useObjectUrl(blob);
  const { t } = useI18n();
  const [failed, setFailed] = useState(false);
  // Pictures saved before unreadable formats were refused: say so instead of leaving a blank.
  if (failed) return <div className={`${className} flex items-center justify-center bg-line p-3 text-center text-xs text-ink`}>{t('myInspo.cannotShow')}</div>;
  return url ? <img src={url} alt={alt} className={className} onError={() => setFailed(true)} data-testid="own-image" /> : <div className={`${className} bg-line`} />;
}
