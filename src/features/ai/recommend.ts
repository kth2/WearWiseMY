import { z } from 'zod';
import { CATALOG_IDS } from '@/data/catalog';
import { LOOKS, lookCandidates, type LookPiece } from '@/data/looks';
import type { OccasionId } from '@/data/profileOptions';
import { UNSURE } from '@/data/profileOptions';
import type { Profile } from '@/db/types';
import type { LookSection } from '@/engine/lookShopping';
import { SYSTEM_PROMPT } from './assistant';
import { COLOURS, FITS, STYLE_IDS, cleanPieces } from './lookFromImage';
import { callAi, type AiConfig, type AiError } from './providers';

/**
 * 为我推荐: full outfits from the user's own profile. With AI set up, the AI picks the looks from
 * our style, item, colour and fit lists; the app checks the answer and builds the shop links.
 * Without AI (or when the answer fails the check) the rule fallback uses the profile's styles.
 * Only what `profileFacts` lists is ever sent: never birth date, age, measurements, or photos.
 */

export interface RecommendInput {
  section: Profile['section'];
  styles: string[];
  colours: Record<string, string | undefined>;
  fits: Record<string, string>;
  budget?: { min?: number; max?: number };
  body?: Profile['body'];
  hair?: Profile['hair'];
  occasion: OccasionId;
  note?: string;
  includeBodyHair: boolean;
}

export interface Recommendation {
  styleId: string;
  section: LookSection;
  pieces: LookPiece[];
  /** From the AI: a short title and why it suits the user. Empty in the rule fallback. */
  title?: string;
  why?: string;
}

const chosen = (groups: Record<string, string[]> | undefined) =>
  Object.fromEntries(Object.entries(groups ?? {}).map(([g, v]) => [g, v.filter((x) => x !== UNSURE)]).filter(([, v]) => (v as string[]).length > 0));

/** Exactly what is sent to the AI, also shown to the user before they press 推荐. */
export function profileFacts(i: RecommendInput): Record<string, unknown> {
  const facts: Record<string, unknown> = {
    clothes: i.section === 'menswear' ? 'menswear' : i.section === 'womenswear' ? 'womenswear' : 'either',
    occasion: i.occasion,
    likedStyles: i.styles,
    likedColours: Object.entries(i.colours).filter(([, v]) => v === 'like').map(([c]) => c),
    avoidColours: Object.entries(i.colours).filter(([, v]) => v === 'dislike').map(([c]) => c),
    fit: i.fits,
  };
  if (i.budget?.min || i.budget?.max) facts.budgetRmPerItem = { min: i.budget.min, max: i.budget.max };
  if (i.includeBodyHair) {
    const body = chosen(i.body);
    const hair = chosen(i.hair);
    if (Object.keys(body).length) facts.bodySelfDescribed = body;
    if (Object.keys(hair).length) facts.hairSelfDescribed = hair;
  }
  const note = i.note?.trim().slice(0, 300);
  if (note) facts.note = note;
  return facts;
}

export function recommendPrompt(i: RecommendInput): string {
  return [
    'Suggest 3 different complete outfits for this person in Malaysia (hot, humid, often air-conditioned indoors).',
    'Use their own choices below; body and hair are what they chose to describe, never judge them. Prefer Asian (Japanese, Korean, Chinese, Southeast Asian) everyday styles.',
    `Person: ${JSON.stringify(profileFacts(i))}`,
    `style must be one of: ${STYLE_IDS.join(', ')}.`,
    'section: "women" or "men" (follow the person\'s clothes choice; if "either", pick).',
    `Each outfit has 3 to 5 pieces. catalog must be one of: ${CATALOG_IDS.join(', ')}. colour one of: ${COLOURS.join(', ')}. fit one of: ${FITS.join(', ')}.`,
    'Never use colours in avoidColours. title: at most 12 words. why: one or two short sentences on why it suits their choices, occasion and the weather.',
    'Answer as {"looks": [{"style": "<style id>", "section": "women"|"men", "title": "...", "why": "...", "pieces": [{"catalog": "...", "colour": "...", "fit": "..."}]}]}.',
  ].join('\n');
}

const answerSchema = z.object({
  looks: z
    .array(
      z.object({
        style: z.string(),
        section: z.enum(['women', 'men']),
        title: z.string().trim().max(120).optional(),
        why: z.string().trim().max(500).optional(),
        pieces: z.array(z.object({ catalog: z.string(), colour: z.string().optional(), fit: z.string().optional() })).min(1).max(8),
      }),
    )
    .min(1)
    .max(5),
});

const sideOf = (section: Profile['section']): LookSection | null => (section === 'menswear' ? 'men' : section === 'womenswear' ? 'women' : null);

/** Checks the AI's looks; keeps only valid ones on the user's side with at least 2 known pieces. */
export function toRecommendations(json: unknown, i: RecommendInput): Recommendation[] {
  const r = answerSchema.safeParse(json);
  if (!r.success) return [];
  const disliked = Object.entries(i.colours).filter(([, v]) => v === 'dislike').map(([c]) => c);
  const side = sideOf(i.section);
  const out: Recommendation[] = [];
  for (const l of r.data.looks) {
    if (!STYLE_IDS.includes(l.style)) continue;
    const section = side ?? l.section;
    const { pieces } = cleanPieces(l.pieces, l.style, section, disliked);
    if (pieces.length < 2) continue;
    out.push({ styleId: l.style, section, pieces, title: l.title || undefined, why: l.why || undefined });
    if (out.length === 3) break;
  }
  return out;
}

/** Looks that suit each occasion, tried before the profile's styles in the rule fallback. */
const OCCASION_LOOKS: Partial<Record<OccasionId, string[]>> = {
  work: ['jp-office', 'kr-office', 'business', 'sea-smart-casual'],
  interview: ['business', 'kr-office', 'jp-office'],
  wedding: ['elegant', 'formal', 'cn-elegant'],
  festive: ['cn-heritage', 'modest', 'id-contemporary', 'elegant'],
  dining: ['kr-smart-casual', 'elegant', 'sea-smart-casual'],
  sport: ['sporty'],
};

/** No AI: three looks from the occasion and the profile's styles, avoiding disliked colours. */
export function ruleRecommendations(i: RecommendInput): Recommendation[] {
  const disliked = Object.entries(i.colours).filter(([, v]) => v === 'dislike').map(([c]) => c);
  const fromStyles = lookCandidates(i.styles);
  const forOccasion = OCCASION_LOOKS[i.occasion] ?? [];
  const ordered = [...forOccasion.filter((s) => fromStyles.includes(s)), ...forOccasion, ...fromStyles].filter((s, n, a) => a.indexOf(s) === n && LOOKS[s]);
  const section = sideOf(i.section) ?? 'women';
  return ordered.slice(0, 3).map((styleId) => ({
    styleId,
    section,
    pieces: cleanPieces(LOOKS[styleId]![section], styleId, section, disliked).pieces,
  }));
}

export type RecommendResult = { looks: Recommendation[]; source: 'ai' | 'rules'; error?: AiError | 'invalid' };

export async function recommend(cfg: AiConfig | null, i: RecommendInput, lang: 'zh' | 'en', fetchImpl?: typeof fetch): Promise<RecommendResult> {
  if (!cfg) return { looks: ruleRecommendations(i), source: 'rules', error: 'notConfigured' };
  const prompt = `${recommendPrompt(i)}\nLanguage for title and why: ${lang === 'zh' ? 'Simplified Chinese' : 'English'}.`;
  const r = await callAi(cfg, SYSTEM_PROMPT, prompt, fetchImpl);
  if (!r.ok) return { looks: ruleRecommendations(i), source: 'rules', error: r.error };
  const looks = toRecommendations(r.json, i);
  return looks.length ? { looks, source: 'ai' } : { looks: ruleRecommendations(i), source: 'rules', error: 'invalid' };
}
