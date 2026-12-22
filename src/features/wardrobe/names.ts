/** Item kinds whose shop name already holds a colour get a plain name when owned. */
const OWN_NAME = new Set(['tshirt', 'blouse', 'whiteSneakers', 'dressShoes', 'loafers']);

/** Display name of an owned item: main colour + item kind, e.g. 白色T恤 / White T-shirt. */
export function itemName(tt: (k: string, v?: Record<string, string | number>) => string, item: { category: string; colours: string[] }): string {
  const colour = item.colours[0];
  return tt('wardrobe.itemName', { colour: colour ? tt(`colourWord.${colour}`) : '', item: rawKind(tt, item.category) }).trim();
}

type Translate = (k: string, v?: Record<string, string | number>) => string;

const rawKind = (tt: Translate, category: string) => tt(OWN_NAME.has(category) ? `own.${category}` : `item.${category}`);

/** The kind of garment without any colour, for places that show the colour separately. */
export function kindName(tt: Translate, category: string): string {
  const name = rawKind(tt, category);
  return name.charAt(0).toUpperCase() + name.slice(1);
}
