'use client';

import type { CatalogId } from '@/data/catalog';
import { groupShops, type Retailer } from '@/engine/search';
import { useI18n } from '@/i18n/I18nProvider';
import { ShopLink } from './ShopLink';

/** Shop links under short headings, so a long list stays easy to scan on a phone. */
export function ShopGroups({
  catalog,
  links,
  testId,
  onOpen,
}: {
  catalog: CatalogId;
  links: { retailer: Retailer; url: string }[];
  testId: string;
  onOpen?: (retailerId: string) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="space-y-3">
      {groupShops(links, (l) => l.retailer, catalog).map(({ group, items }) => (
        <div key={group} data-testid={`shops-${group}`}>
          <p className="mb-1.5 text-xs text-muted">{t(`shop.group.${group}`)}</p>
          <div className="flex flex-wrap gap-2">
            {items.map(({ retailer, url }) => (
              <ShopLink
                key={retailer.id}
                href={url}
                onOpen={() => onOpen?.(retailer.id)}
                className="flex min-h-11 items-center rounded-xl bg-soft px-3 text-sm font-semibold text-accent"
                testId={`${testId}-${retailer.id}`}
              >
                {retailer.name}
              </ShopLink>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
