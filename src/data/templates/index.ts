import { z } from 'zod';
import { CATALOG } from '../catalog';
import { COLOURS, OCCASIONS, FITS, SECTIONS } from '../profileOptions';
import { FABRICS } from '../catalog';
import { AGE_BANDS } from '@/engine/age';
import men from './menswear-35-44-daily-work.json';
import women from './womenswear-25-34-daily-work.json';
import any from './any-18-34-daily.json';

/** Template format (spec §5.1). Prices are never written in templates. */
const text = z.object({ zh: z.string().min(1), en: z.string().min(1) });

export const templateItemSchema = z.object({
  id: z.string().min(1),
  priority: z.number().int().min(1),
  catalog: z.enum(Object.keys(CATALOG) as [keyof typeof CATALOG, ...(keyof typeof CATALOG)[]]),
  qty: z.number().int().min(1).max(5),
  colours: z.array(z.enum(COLOURS)).min(1),
  fit: z.enum(FITS as [string, ...string[]]).optional(),
  fabric: z.enum(FABRICS),
  formality: z.number().int().min(1).max(5),
  occasions: z.array(z.enum(OCCASIONS)).min(1),
  reason: text,
});

export const templateSchema = z
  .object({
    id: z.string().min(1),
    status: z.enum(['draft', 'reviewed']),
    section: z.enum(SECTIONS as [string, ...string[]]),
    ageBands: z.array(z.enum(AGE_BANDS as [string, ...string[]])).min(1),
    occasions: z.array(z.enum(OCCASIONS)).min(1),
    note: text.optional(),
    items: z.array(templateItemSchema).min(10).max(15),
  })
  .strict();

export type Template = z.infer<typeof templateSchema>;
export type TemplateItem = z.infer<typeof templateItemSchema>;

export const TEMPLATES: Template[] = [men, women, any].map((t) => templateSchema.parse(t));
