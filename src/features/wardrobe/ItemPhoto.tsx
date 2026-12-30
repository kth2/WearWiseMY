'use client';

import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { getDb } from '@/db/schema';
import type { WardrobeItem } from '@/db/types';
import { sideFromSection } from '@/data/garments';
import { GarmentPhoto } from '@/components/GarmentPhoto';
import { useI18n } from '@/i18n/I18nProvider';

export function usePhotoUrl(photoId?: number): string | undefined {
  const photo = useLiveQuery(async () => (photoId !== undefined ? getDb().photos.get(photoId) : undefined), [photoId]);
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!photo) return;
    const u = URL.createObjectURL(photo.blob);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- object URL must be made and revoked in an effect
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [photo]);
  return photo ? url : undefined;
}

/** A garment the user owns: their own photo, or an example of that kind in its colour. */
export function ItemPhoto({ item, className, onUnreadable }: { item: Pick<WardrobeItem, 'category' | 'colours' | 'photoId'>; className?: string; onUnreadable?: () => void }) {
  const { profile } = useI18n();
  const ownUrl = usePhotoUrl(item.photoId);
  return <GarmentPhoto catalog={item.category} colour={item.colours[0]} side={sideFromSection(profile?.section)} ownUrl={ownUrl} onOwnFailed={onUnreadable} className={className} />;
}
