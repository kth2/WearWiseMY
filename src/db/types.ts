/** Local data model (spec §11.2). All values stay on the device. */

export type Language = 'zh' | 'en';
export type Units = 'cm' | 'in';
export type Section = 'menswear' | 'womenswear' | 'any';
export type Fit = 'slim' | 'regular' | 'relaxed' | 'oversized';
export type ColourPrefType = 'like' | 'dislike' | 'explore';

export interface Profile {
  id: 'me';
  nickname?: string;
  /** ISO date YYYY-MM-DD. Only used to compute age; never shown elsewhere, never sent to AI. */
  dateOfBirth?: string;
  /** Only set when there is no dateOfBirth. */
  manualAge?: number;
  /** ISO date when manualAge was last set; used for the yearly reminder. */
  manualAgeSetAt?: string;
  section: Section;
  language: Language;
  units: Units;
  /** Per-item price range in RM (spec §4.6). */
  budgetMinRm?: number;
  budgetMaxRm?: number;
  totalBudgetRm?: number;
  /** Self-selected body description: groupId -> option ids. Never inferred. */
  body?: Record<string, string[]>;
  /** Self-selected hair / headwear / facial hair: groupId -> option ids. Never inferred. */
  hair?: Record<string, string[]>;
  onboardingStep?: number;
  onboardingDone?: boolean;
  privacyAcknowledgedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type MeasurementType =
  | 'height'
  | 'chest'
  | 'waist'
  | 'hip'
  | 'shoulder'
  | 'inseam'
  | 'weight'
  | 'footLength'
  | 'fingerCircumference';

export interface Measurement {
  id?: number;
  type: MeasurementType;
  /** cm for lengths, kg for weight. */
  value: number;
  /** ISO timestamp. */
  recordedAt: string;
}

export interface ReferenceGarment {
  id?: number;
  category: string;
  measurements: Record<string, number>;
}

export interface FitPref {
  category: string;
  fit: Fit;
}

export interface StylePref {
  styleId: string;
  rank: number;
}

export interface ColourPref {
  colour: string;
  type: ColourPrefType;
}

export interface OccasionPref {
  occasion: string;
  /** Reserved for per-occasion budgets (not shown in 1B UI). */
  budgetMinRm?: number;
  budgetMaxRm?: number;
}

export interface WardrobeItem {
  id?: number;
  category: string;
  colours: string[];
  pattern?: string;
  fabric?: string;
  formality?: number;
  sizeLabel?: string;
  brand?: string;
  priceRm?: number;
  purchasedAt?: string;
  photoId?: number;
  garmentMeasurements?: Record<string, number>;
  /** 1E additions, all optional. */
  fit?: Fit;
  metal?: string;
  neckline?: string;
  necklaceLength?: string;
  createdAt: string;
}

export interface Photo {
  id?: number;
  blob: Blob;
}

export interface WearLogEntry {
  id?: number;
  itemId: number;
  wornAt: string;
}

export interface Outfit {
  id?: number;
  itemIds: number[];
  occasion: string;
  score: number;
  knownDimensions: string[];
  explanation: string;
  createdAt: string;
}

export interface OutfitFeedback {
  id?: number;
  outfitId: number;
  rating: number;
  createdAt: string;
}

export interface ShoppingListItem {
  id?: number;
  /** Template item key (templateId:itemId), used to avoid duplicates. */
  itemKey?: string;
  spec: Record<string, unknown>;
  priority: number;
  targetPriceRm?: number;
  status: 'wanted' | 'bought';
  actualPriceRm?: number;
  platform?: string;
  purchasedAt?: string;
}

export interface AiSettings {
  id: 'ai';
  provider: string;
  model: string;
  endpoint?: string;
}

/** API keys are stored apart from settings so they are easy to exclude from exports. */
export interface Secret {
  id: string;
  value: string;
}

/** User-edited search keywords for one checklist item (1C). */
export interface KeywordOverride {
  itemKey: string;
  zh?: string;
  en?: string;
}

/** "结果不对" feedback for a search link (1C). */
export interface SearchFeedback {
  id?: number;
  itemKey: string;
  retailer: string;
  query: string;
  createdAt: string;
}

/** A Pinterest pin or board link the user saved for one inspiration style (1G). Only the link is kept. */
export interface PinterestLink {
  id?: number;
  styleId: string;
  url: string;
  kind: 'pin' | 'board' | 'short';
  createdAt: string;
}

/** A picture the user added to an inspiration style ("我的灵感"), e.g. a Pinterest screenshot. Device only. */
export interface MyInspiration {
  id?: number;
  styleId: string;
  photoId: number;
  section: 'women' | 'men' | 'any';
  /** Optional page the picture came from (e.g. the Pinterest pin), so the user can find it again. */
  link?: string;
  createdAt: string;
}
