import type { MessageKey } from '@/i18n';
import { withBase } from '@/lib/basePath';

/**
 * Inspiration slots for the home screen (1A). Until the licensed image library
 * arrives in 1G, each slot shows a local fallback image (abstract colour study,
 * no people, no brands). Status: 仅示范 / demo only.
 */
export interface InspirationSlot {
  id: string;
  region: 'jp' | 'kr' | 'cntw' | 'sea' | 'general';
  title: MessageKey;
  fallbackImage: string;
}

export const INSPIRATION_SLOTS: InspirationSlot[] = [
  { id: 'jp-minimal', region: 'jp', title: 'inspiration.style.jpMinimal', fallbackImage: withBase('/fallback/jp.svg') },
  { id: 'kr-office', region: 'kr', title: 'inspiration.style.krOffice', fallbackImage: withBase('/fallback/kr.svg') },
  { id: 'tw-modern', region: 'cntw', title: 'inspiration.style.twModernTraditional', fallbackImage: withBase('/fallback/cntw.svg') },
  { id: 'my-tropical', region: 'sea', title: 'inspiration.style.myTropical', fallbackImage: withBase('/fallback/sea.svg') },
  { id: 'general', region: 'general', title: 'inspiration.style.general', fallbackImage: withBase('/fallback/general.svg') },
];

export const REGION_LABEL: Record<InspirationSlot['region'], MessageKey> = {
  jp: 'inspiration.region.jp',
  kr: 'inspiration.region.kr',
  cntw: 'inspiration.region.cntw',
  sea: 'inspiration.region.sea',
  general: 'inspiration.region.general',
};
