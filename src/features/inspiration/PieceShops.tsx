'use client';

import { useI18n } from '@/i18n/I18nProvider';
import type { Look, LookPiece } from '@/data/looks';
import { pieceLinks, type LookSection } from '@/engine/lookShopping';
import { ShopLink } from '@/features/shop/ShopLink';

/** Every shop that sells this kind of piece, as search links, with a button to keep the piece for later. */
export function PieceShops({ piece, section, look, inList, onAdd }: { piece: LookPiece; section: LookSection; look: Look; inList: boolean; onAdd: () => void }) {
  const { t } = useI18n();
  const links = pieceLinks(piece, section, look);
  const withPage = links.filter((l) => l.fallback);
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        {links.map((l) => (
          <ShopLink key={l.retailer.id} href={l.url} className="flex min-h-11 items-center justify-between gap-1 rounded-xl bg-soft px-3 text-sm font-semibold text-accent" testId={`look-link-${l.retailer.id}`}>
            <span>{l.retailer.name}</span>
            <span aria-hidden="true">↗</span>
          </ShopLink>
        ))}
      </div>
      {inList ? null : (
        <button type="button" className="btn-secondary mt-3 w-full text-sm" onClick={onAdd} data-testid="look-add">
          {t('look.add')}
        </button>
      )}
      {withPage.length ? (
        <p className="mt-2 text-xs text-muted">
          {t('look.categoryHint')}{' '}
          {withPage.map((l) => (
            <a key={l.retailer.id} href={l.fallback!} target="_blank" rel="noopener noreferrer" className="mr-2 inline-block py-1 text-accent underline">
              {t('look.categoryPage', { shop: l.retailer.name })}
            </a>
          ))}
        </p>
      ) : null}
    </>
  );
}
