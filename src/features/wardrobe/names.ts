/** Item kinds whose shop name already holds a colour get a plain name when owned. */
const OWN_NAME = new Set(['whiteSneakers', 'dressShoes', 'loafers']);

/** Display name of an owned item: main colour + item kind, e.g. 白纯色T恤 / White plain T-shirt. */
export function itemName(tt: (k: string, v?: Record<string, string | number>) => string, item: { category: string; colours: string[] }): string {
  const colour = item.colours[0];
  const kind = OWN_NAME.has(item.category) ? `own.${item.category}` : `item.${item.category}`;
  return tt('wardrobe.itemName', { colour: colour ? tt(`colour.${colour}`) : '', item: tt(kind) });
}
