import Dexie, { type EntityTable, type Transaction } from 'dexie';
import type {
  AiSettings,
  ColourPref,
  FitPref,
  Measurement,
  OccasionPref,
  Outfit,
  OutfitFeedback,
  Photo,
  Profile,
  ReferenceGarment,
  Secret,
  KeywordOverride,
  SearchFeedback,
  PinterestLink,
  MyInspiration,
  ShoppingListItem,
  StylePref,
  WardrobeItem,
  WearLogEntry,
} from './types';

export const DB_NAME = 'wearwise-my';

export interface SchemaVersion {
  version: number;
  stores: Record<string, string | null>;
  upgrade?: (tx: Transaction) => Promise<void> | void;
}

/**
 * Every schema change adds a new entry here; existing entries are never edited.
 * Dexie keeps data across versions; an `upgrade` moves data when a shape changes.
 */
export const SCHEMA_VERSIONS: SchemaVersion[] = [
  {
    version: 1,
    stores: {
      profile: 'id',
      measurements: '++id, type, recordedAt, [type+recordedAt]',
      referenceGarments: '++id, category',
      fitPrefs: 'category',
      stylePrefs: 'styleId, rank',
      colourPrefs: 'colour, type',
      occasionPrefs: 'occasion',
      wardrobeItems: '++id, category, createdAt',
      photos: '++id',
      wearLog: '++id, itemId, wornAt',
      outfits: '++id, occasion, createdAt',
      outfitFeedback: '++id, outfitId, createdAt',
      shoppingList: '++id, priority, status',
      aiSettings: 'id',
      secrets: 'id',
    },
  },
  {
    // 1C: edited search keywords and "结果不对" feedback, both kept on the device.
    version: 2,
    stores: {
      keywordOverrides: 'itemKey',
      searchFeedback: '++id, itemKey, retailer, createdAt',
    },
  },
  {
    // 1G: Pinterest pin/board links the user saved per inspiration style (links only, no copied images).
    version: 3,
    stores: {
      pinterestLinks: '++id, styleId, createdAt',
    },
  },
  {
    // My inspiration: pictures the user adds to a style (stored in `photos`, device only).
    version: 4,
    stores: {
      myInspiration: '++id, styleId, createdAt',
    },
  },
];

export class WearWiseDB extends Dexie {
  profile!: EntityTable<Profile, 'id'>;
  measurements!: EntityTable<Measurement, 'id'>;
  referenceGarments!: EntityTable<ReferenceGarment, 'id'>;
  fitPrefs!: EntityTable<FitPref, 'category'>;
  stylePrefs!: EntityTable<StylePref, 'styleId'>;
  colourPrefs!: EntityTable<ColourPref, 'colour'>;
  occasionPrefs!: EntityTable<OccasionPref, 'occasion'>;
  wardrobeItems!: EntityTable<WardrobeItem, 'id'>;
  photos!: EntityTable<Photo, 'id'>;
  wearLog!: EntityTable<WearLogEntry, 'id'>;
  outfits!: EntityTable<Outfit, 'id'>;
  outfitFeedback!: EntityTable<OutfitFeedback, 'id'>;
  shoppingList!: EntityTable<ShoppingListItem, 'id'>;
  aiSettings!: EntityTable<AiSettings, 'id'>;
  secrets!: EntityTable<Secret, 'id'>;
  keywordOverrides!: EntityTable<KeywordOverride, 'itemKey'>;
  searchFeedback!: EntityTable<SearchFeedback, 'id'>;
  pinterestLinks!: EntityTable<PinterestLink, 'id'>;
  myInspiration!: EntityTable<MyInspiration, 'id'>;

  constructor(name: string = DB_NAME, versions: SchemaVersion[] = SCHEMA_VERSIONS) {
    super(name);
    for (const v of versions) {
      const stage = this.version(v.version).stores(v.stores);
      if (v.upgrade) stage.upgrade(v.upgrade);
    }
  }
}

let instance: WearWiseDB | null = null;

/** Lazily opens the on-device database (browser only). */
export function getDb(): WearWiseDB {
  if (!instance) instance = new WearWiseDB();
  return instance;
}

/** Test helper: replace the singleton. */
export function setDbForTests(db: WearWiseDB | null): void {
  instance = db;
}
