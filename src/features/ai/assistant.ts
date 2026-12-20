import { z } from 'zod';
import { OCCASIONS, type OccasionId } from '@/data/profileOptions';
import { callAi, type AiConfig, type AiError } from './providers';

/**
 * The AI only turns free text into a structured request and explains the rule engine's result
 * (spec §10). It never picks outfits, prices, stock, products or sizes. Every answer is checked
 * with a schema; when that fails the app falls back to the plain rule result.
 */

export const SYSTEM_PROMPT = [
  'You are the helper inside WearWise MY, a clothing app for everyday people in Malaysia.',
  'Tone: everyday, simple, not trend-chasing; Japanese/Korean-style basics; Asian fits; hot and humid tropical weather; never encourage buying more.',
  'You never invent prices, stock, products, brands or sizes, and you never change the outfits you are given: a rule engine chooses them.',
  'Never comment on anyone\'s body or looks. Always answer with JSON only, in the exact shape asked for.',
].join(' ');

export interface Intent {
  occasion: OccasionId;
  aircon: boolean;
}

const intentSchema = z.object({
  occasion: z.enum(OCCASIONS),
  aircon: z.boolean().optional().default(false),
});

const replySchema = z.object({ reply: z.string().trim().min(1).max(1500) });

/** What step 1 sends: the user's own words and the list of occasions. Nothing else. */
export function intentPrompt(text: string): string {
  return [
    `Occasions: ${OCCASIONS.join(', ')} (dining = meals, dinners, dates; festive = Chinese New Year, Raya, Deepavali, Christmas).`,
    'From the user\'s message, pick the one occasion that fits best and whether they will be in air-conditioning.',
    'Answer as {"occasion": "<one of the occasions>", "aircon": true|false}.',
    `User message: """${text.slice(0, 500)}"""`,
  ].join('\n');
}

const KEYWORDS: [OccasionId, RegExp][] = [
  ['wedding', /婚宴|婚礼|喜酒|喝喜|wedding/i],
  ['interview', /面试|interview/i],
  ['sport', /运动|健身|跑步|打球|gym|sport|run|jog|hik/i],
  ['festive', /新年|过年|节庆|开斋|屠妖|圣诞|拜年|raya|deepavali|christmas|new year|cny|festiv/i],
  ['dining', /晚餐|晚宴|聚餐|约会|吃饭|饭局|dinner|date|lunch|dining|meal/i],
  ['work', /上班|公司|办公|开会|office|work|meeting/i],
];

/** The no-AI fallback: plain keyword rules. */
export function ruleIntent(text: string): Intent {
  const occasion = KEYWORDS.find(([, re]) => re.test(text))?.[0] ?? 'daily';
  return { occasion, aircon: /冷气|空调|air.?con/i.test(text) };
}

export type IntentResult = { intent: Intent; source: 'ai' | 'rules'; error?: AiError | 'invalid' };

export async function interpret(cfg: AiConfig | null, text: string, fetchImpl?: typeof fetch): Promise<IntentResult> {
  if (!cfg) return { intent: ruleIntent(text), source: 'rules', error: 'notConfigured' };
  const r = await callAi(cfg, SYSTEM_PROMPT, intentPrompt(text), fetchImpl);
  if (!r.ok) return { intent: ruleIntent(text), source: 'rules', error: r.error };
  const parsed = intentSchema.safeParse(r.json);
  if (!parsed.success) return { intent: ruleIntent(text), source: 'rules', error: 'invalid' };
  return { intent: parsed.data, source: 'ai' };
}

/** Plain-text description of the engine's result: item names, followed rules, score, gaps. No body data. */
export interface ResultSummary {
  occasion: string;
  outfits: { items: string[]; rules: string[]; score: number }[];
  missing: string[];
}

export function explainPrompt(lang: 'zh' | 'en', question: string, s: ResultSummary): string {
  return [
    `Reply language: ${lang === 'zh' ? 'Simplified Chinese' : 'English'}. Keep it short and friendly, under 120 words${lang === 'zh' ? ' (about 200 Chinese characters)' : ''}.`,
    'Explain the rule engine result below to the user in spoken language. Do not add, remove or change any item. Do not mention prices, stock or sizes.',
    `User asked: """${question.slice(0, 500)}"""`,
    `Occasion: ${s.occasion}`,
    s.outfits.length
      ? s.outfits.map((o, i) => `Outfit ${i + 1} (rule match ${o.score}/100): ${o.items.join(', ')}. Rules met: ${o.rules.join('; ')}`).join('\n')
      : `No outfit possible from the wardrobe. Missing: ${s.missing.join(', ')}`,
    'Answer as {"reply": "<your explanation>"}.',
  ].join('\n');
}

export type ExplainResult = { ok: true; reply: string } | { ok: false; error: AiError | 'invalid' };

export async function explain(cfg: AiConfig, lang: 'zh' | 'en', question: string, s: ResultSummary, fetchImpl?: typeof fetch): Promise<ExplainResult> {
  const r = await callAi(cfg, SYSTEM_PROMPT, explainPrompt(lang, question, s), fetchImpl);
  if (!r.ok) return { ok: false, error: r.error };
  const parsed = replySchema.safeParse(r.json);
  return parsed.success ? { ok: true, reply: parsed.data.reply } : { ok: false, error: 'invalid' };
}

/** Connection test: a tiny request that must come back as {"ok": true}. */
export async function testConnection(cfg: AiConfig, fetchImpl?: typeof fetch): Promise<{ ok: true } | { ok: false; error: AiError | 'invalid' }> {
  const r = await callAi(cfg, 'Answer with JSON only.', 'Reply exactly {"ok": true}', fetchImpl);
  if (!r.ok) return { ok: false, error: r.error };
  return z.object({ ok: z.literal(true) }).safeParse(r.json).success ? { ok: true } : { ok: false, error: 'invalid' };
}
