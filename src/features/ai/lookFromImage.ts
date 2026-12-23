import { z } from 'zod';
import { CATALOG_IDS, COLOUR_WORDS, catalogEntry, type CatalogId, type FabricId } from '@/data/catalog';
import { LOOKS, type LookPiece } from '@/data/looks';
import { STYLES } from '@/data/inspiration';
import type { LookSection } from '@/engine/lookShopping';
import { blobBytes } from '@/features/data/backup';
import { SYSTEM_PROMPT } from './assistant';
import { callAi, type AiConfig, type AiError, type AiImage } from './providers';

/**
 * AI 认图: the user picks a picture and presses 分析. The AI only names the closest style from our
 * list and the kinds of pieces it sees (from our catalogue, colours and fits). The app then builds
 * the shop search links itself. Nothing about the person in the picture is asked for or kept.
 */

export const FITS = ['slim', 'regular', 'relaxed', 'oversized'] as const;
export const COLOURS = Object.keys(COLOUR_WORDS);
/** Styles the AI may choose from; shaved-head styles are left out, so it never has to judge anyone's hair. */
export const STYLE_IDS = STYLES.filter((s) => !s.only).map((s) => s.id);
const NEUTRALS = ['black', 'white', 'grey', 'navy', 'beige', 'khaki'];

export interface ImageLook {
  styleId: string;
  section: LookSection;
  pieces: LookPiece[];
  /** Pieces the AI named that are not in our catalogue (dropped). */
  dropped: number;
}

const pieceSchema = z.object({
  catalog: z.string(),
  colour: z.string().optional(),
  fit: z.string().optional(),
});

const answerSchema = z.object({
  style: z.string(),
  section: z.enum(['women', 'men']),
  pieces: z.array(pieceSchema).min(1).max(8),
});

export function imagePrompt(preferred: LookSection): string {
  return [
    'Look at the clothes in this picture. Describe only the clothing, never the person (no age, ethnicity, body or looks).',
    `Pick the one closest style id from: ${STYLE_IDS.join(', ')}.`,
    `Say whether the clothes are womenswear or menswear ("women" or "men"); if unclear use "${preferred}".`,
    `List up to 6 visible pieces. catalog must be one of: ${CATALOG_IDS.join(', ')}.`,
    `colour must be one of: ${COLOURS.join(', ')}. fit must be one of: ${FITS.join(', ')}.`,
    'Answer as {"style": "<style id>", "section": "women"|"men", "pieces": [{"catalog": "<id>", "colour": "<colour>", "fit": "<fit>"}]}.',
  ].join('\n');
}

/**
 * Checks AI-named pieces against our lists: unknown items and repeats are dropped, unknown colours
 * and fits get safe defaults, and colours the user dislikes are swapped for a neutral they don't.
 */
export function cleanPieces(
  raw: { catalog: string; colour?: string; fit?: string }[],
  styleId: string,
  section: LookSection,
  disliked: string[] = [],
): { pieces: LookPiece[]; dropped: number } {
  const look = LOOKS[styleId];
  const fabricFor = (catalog: CatalogId): FabricId =>
    look?.[section].find((p) => p.catalog === catalog)?.fabric ?? (catalogEntry(catalog).sizeKind === 'shoes' ? 'canvas' : 'cotton');
  const neutral = NEUTRALS.find((c) => !disliked.includes(c)) ?? 'black';
  const seen = new Set<string>();
  const pieces: LookPiece[] = [];
  let dropped = 0;
  for (const p of raw) {
    if (!(CATALOG_IDS as string[]).includes(p.catalog) || seen.has(p.catalog)) {
      dropped++;
      continue;
    }
    seen.add(p.catalog);
    const catalog = p.catalog as CatalogId;
    const colour = p.colour && COLOURS.includes(p.colour) && !disliked.includes(p.colour) ? p.colour : neutral;
    pieces.push({
      catalog,
      colour,
      fit: (FITS as readonly string[]).includes(p.fit ?? '') ? (p.fit as LookPiece['fit']) : 'regular',
      fabric: fabricFor(catalog),
    });
  }
  return { pieces, dropped };
}

/** Checks the AI's answer against our lists; anything unknown is dropped or replaced with a safe default. */
export function toImageLook(json: unknown, preferred: LookSection): ImageLook | null {
  void preferred;
  const r = answerSchema.safeParse(json);
  if (!r.success) return null;
  const styleId = STYLE_IDS.includes(r.data.style) ? r.data.style : null;
  if (!styleId) return null;
  const { pieces, dropped } = cleanPieces(r.data.pieces, styleId, r.data.section);
  if (!pieces.length) return null;
  return { styleId, section: r.data.section, pieces, dropped };
}

export async function blobToAiImage(blob: Blob): Promise<AiImage> {
  const bytes = await blobBytes(blob);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return { mimeType: blob.type || 'image/jpeg', base64: btoa(bin) };
}

export type ImageLookResult = { ok: true; look: ImageLook } | { ok: false; error: AiError | 'invalid' };

export async function lookFromImage(cfg: AiConfig | null, image: AiImage, preferred: LookSection, fetchImpl?: typeof fetch): Promise<ImageLookResult> {
  if (!cfg) return { ok: false, error: 'notConfigured' };
  const r = await callAi(cfg, SYSTEM_PROMPT, imagePrompt(preferred), fetchImpl, image);
  if (!r.ok) return { ok: false, error: r.error };
  const look = toImageLook(r.json, preferred);
  return look ? { ok: true, look } : { ok: false, error: 'invalid' };
}
