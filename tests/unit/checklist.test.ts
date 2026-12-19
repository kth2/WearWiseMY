import { describe, expect, it } from 'vitest';
import { TEMPLATES, templateSchema } from '@/data/templates';
import { CATALOG, catalogEntry, type CatalogId } from '@/data/catalog';
import { buildChecklist, chooseColours, selectTemplate, type ChecklistInput } from '@/engine/checklist';
import zh from '@/i18n/zh.json';
import en from '@/i18n/en.json';

const fitOf = (c: string) => catalogEntry(c as CatalogId).fitCategory;
const base: ChecklistInput = { section: 'menswear', band: '35-44', occasions: ['daily', 'work'], colours: {}, fits: {}, owned: [] };

describe('templates', () => {
  it('there are 2–3 draft templates, each valid with 10–15 items and no prices', () => {
    expect(TEMPLATES.length).toBeGreaterThanOrEqual(2);
    expect(TEMPLATES.length).toBeLessThanOrEqual(3);
    for (const t of TEMPLATES) {
      expect(t.status).toBe('draft');
      expect(t.items.length).toBeGreaterThanOrEqual(10);
      expect(t.items.length).toBeLessThanOrEqual(15);
      expect(JSON.stringify(t)).not.toMatch(/price|RM\d/i);
    }
  });

  it('rejects an invalid template', () => {
    const bad = { ...TEMPLATES[0], items: [{ ...TEMPLATES[0]!.items[0], colours: ['neon'] }] };
    expect(templateSchema.safeParse(bad).success).toBe(false);
  });

  it('every catalog entry and fabric has labels in both languages', () => {
    for (const id of Object.keys(CATALOG)) {
      expect(zh).toHaveProperty([`item.${id}`]);
      expect(en).toHaveProperty([`item.${id}`]);
    }
    for (const t of TEMPLATES) for (const i of t.items) expect(zh).toHaveProperty([`fabric.${i.fabric}`]);
  });
});

describe('selectTemplate', () => {
  it('picks by section, age band and occasions', () => {
    expect(selectTemplate(TEMPLATES, base).template.id).toBe('menswear-35-44-daily-work');
    expect(selectTemplate(TEMPLATES, { ...base, section: 'womenswear', band: '25-34' }).template.id).toBe('womenswear-25-34-daily-work');
    expect(selectTemplate(TEMPLATES, { section: 'any', band: '18-24', occasions: ['daily'] }).template.id).toBe('any-18-34-daily');
  });

  it('reports when the match is not exact but still returns the closest', () => {
    const c = selectTemplate(TEMPLATES, { section: 'menswear', band: '18-24', occasions: [] });
    expect(c.template.section).toBe('menswear');
    expect(c.exact).toBe(false);
  });

  it('every age band gets a list for every section (age never blocks)', () => {
    for (const band of ['18-24', '25-34', '35-44', '45-54', '55+', null] as const)
      for (const section of ['menswear', 'womenswear', 'any'] as const)
        expect(selectTemplate(TEMPLATES, { section, band, occasions: [] }).template.items.length).toBeGreaterThanOrEqual(10);
  });
});

describe('buildChecklist', () => {
  const tpl = selectTemplate(TEMPLATES, base).template;

  it('excludes disliked colours and fills with neutrals', () => {
    const list = buildChecklist(tpl, { ...base, colours: { navy: 'dislike', white: 'dislike' } }, fitOf);
    for (const row of list) {
      expect(row.colours).not.toContain('navy');
      expect(row.colours).not.toContain('white');
    }
    const tee = list.find((r) => r.item.id === 'tee')!;
    expect(tee.colours).toHaveLength(3);
    expect(tee.colourReplaced).toBe(true);
  });

  it('puts liked colours first', () => {
    expect(chooseColours(['white', 'grey', 'navy'], { navy: 'like' }).colours[0]).toBe('navy');
  });

  it("uses the user's fit per category, else the template's, else regular", () => {
    const list = buildChecklist(tpl, { ...base, fits: { trousers: 'slim' } }, fitOf);
    expect(list.find((r) => r.item.id === 'chino')!.fit).toBe('slim');
    expect(list.find((r) => r.item.id === 'tee')!.fit).toBe('regular');
  });

  it('marks owned items as no need to buy', () => {
    const list = buildChecklist(tpl, { ...base, owned: [{ category: 'jeans', colours: ['navy'], formality: 2 }] }, fitOf);
    expect(list.find((r) => r.item.id === 'jeans')!.owned).toBe(true);
    expect(list.find((r) => r.item.id === 'chino')!.owned).toBe(false);
    const differentFormality = buildChecklist(tpl, { ...base, owned: [{ category: 'jeans', colours: ['navy'], formality: 5 }] }, fitOf);
    expect(differentFormality.find((r) => r.item.id === 'jeans')!.owned).toBe(false);
  });

  it('keeps template priority order', () => {
    const p = buildChecklist(tpl, base, fitOf).map((r) => r.item.priority);
    expect(p).toEqual([...p].sort((a, b) => a - b));
  });
});
