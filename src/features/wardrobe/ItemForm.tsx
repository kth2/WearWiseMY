'use client';

/* eslint-disable @next/next/no-img-element -- the photo just picked, from a blob URL */
import { useRef, useState, type FormEvent } from 'react';
import { FilePick } from '@/components/FilePick';
import { GarmentPhoto } from '@/components/GarmentPhoto';
import { sideFromSection, type GarmentSide } from '@/data/garments';
import { useI18n } from '@/i18n/I18nProvider';
import { translate, type MessageKey } from '@/i18n';
import { CATALOG_IDS, FABRICS, type CatalogId } from '@/data/catalog';
import { COLOURS, COLOUR_HEX, FITS } from '@/data/profileOptions';
import { ITEM_META, METALS, METAL_SLOTS, NECKLACE_LENGTHS, NECKLINES, PATTERNS, SLOTS } from '@/data/wardrobe';
import { DIMENSIONS } from '@/engine/sizeCheck';
import { fromCm, toCm } from '@/engine/units';
import { Chip, ErrorText, parseNumber } from '@/features/profile/ui';
import type { WardrobeItem } from '@/db/types';
import { keepStorage } from '@/features/inspiration/myInspiration';
import { useObjectUrl } from '@/features/inspiration/useObjectUrl';
import { readPicture } from '@/lib/pictures';
import { addItem, updateItem, type ItemInput } from './repo';
import { itemName, kindName } from './names';

/** Common basics for one-tap adding: pick the item, then only a colour (spec §8.1). */
const BASICS: CatalogId[] = ['tshirt', 'jeans', 'chino', 'oxfordShirt', 'polo', 'whiteSneakers', 'loafers', 'belt', 'watch'];

interface Props {
  initial?: WardrobeItem;
  onSaved: (id: number) => void;
}

const opt = (s: string) => (s.trim() === '' ? undefined : s.trim());

export function ItemForm({ initial, onSaved }: Props) {
  const { t, lang, units, profile } = useI18n();
  const side = sideFromSection(profile?.section);
  const tt = (k: string, v?: Record<string, string | number>) => translate(lang, k as MessageKey, v);
  const unit = units === 'in' ? 'in' : 'cm';
  const [category, setCategory] = useState<string | undefined>(initial?.category);
  const [colour, setColour] = useState<string | undefined>(initial?.colours[0]);
  const [colour2, setColour2] = useState<string | undefined>(initial?.colours[1]);
  const [more, setMore] = useState(false);
  const [pattern, setPattern] = useState(initial?.pattern);
  const [fabric, setFabric] = useState(initial?.fabric);
  const [formality, setFormality] = useState(initial?.formality);
  const [fit, setFit] = useState(initial?.fit);
  const [metal, setMetal] = useState(initial?.metal);
  const [neckline, setNeckline] = useState(initial?.neckline);
  const [necklaceLength, setNecklaceLength] = useState(initial?.necklaceLength);
  const [sizeLabel, setSizeLabel] = useState(initial?.sizeLabel ?? '');
  const [brand, setBrand] = useState(initial?.brand ?? '');
  const [price, setPrice] = useState(initial?.priceRm !== undefined ? String(initial.priceRm) : '');
  const [purchasedAt, setPurchasedAt] = useState(initial?.purchasedAt?.slice(0, 10) ?? '');
  const [measure, setMeasure] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(initial?.garmentMeasurements ?? {}).map(([d, v]) => [d, String(fromCm(v, units))])),
  );
  const [photo, setPhoto] = useState<Blob | null | undefined>(undefined);
  const [reading, setReading] = useState(false);
  const [photoError, setPhotoError] = useState<MessageKey | null>(null);
  const pickNo = useRef(0);
  const preview = useObjectUrl(photo);
  const [photoKey, setPhotoKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const meta = category ? ITEM_META[category as CatalogId] : undefined;
  const sizeKind = meta?.slot === 'bottom' ? 'bottom' : meta && ['top', 'outer', 'onePiece'].includes(meta.slot) ? 'top' : undefined;
  const toggle = <T,>(cur: T | undefined, v: T) => (cur === v ? undefined : v);

  /** Big phone photos are made smaller first; one that can't be shown is refused here, not saved as a blank. */
  async function pickPhoto(file: File | undefined) {
    if (!file) return;
    const no = ++pickNo.current;
    setReading(true);
    setPhotoError(null);
    const read = await readPicture(file);
    if (no !== pickNo.current) return;
    setReading(false);
    setPhotoKey((k) => k + 1);
    if ('error' in read) setPhotoError(`myInspo.error.${read.error}`);
    else setPhoto(read.blob);
  }

  function reset() {
    setCategory(undefined);
    setColour(undefined);
    setColour2(undefined);
    setMore(false);
    setPattern(undefined);
    setFabric(undefined);
    setFormality(undefined);
    setFit(undefined);
    setMetal(undefined);
    setNeckline(undefined);
    setNecklaceLength(undefined);
    setSizeLabel('');
    setBrand('');
    setPrice('');
    setPurchasedAt('');
    setMeasure({});
    setPhoto(undefined);
    setPhotoError(null);
    setPhotoKey((k) => k + 1);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setAdded(null);
    if (!category) return setError(t('wardrobe.needCategory'));
    if (!colour) return setError(t('wardrobe.needColour'));
    const priceN = parseNumber(price);
    if (price.trim() && (priceN === undefined || !Number.isFinite(priceN) || priceN < 0)) return setError(t('wardrobe.badNumber'));
    const gm: Record<string, number> = {};
    for (const [d, v] of Object.entries(measure)) {
      const n = parseNumber(v);
      if (v.trim() === '') continue;
      if (n === undefined || !Number.isFinite(n) || n <= 0) return setError(t('wardrobe.badNumber'));
      gm[d] = toCm(n, units);
    }
    const slot = meta?.slot;
    const input: ItemInput = {
      category,
      colours: colour2 && colour2 !== colour ? [colour, colour2] : [colour],
      pattern,
      fabric,
      formality,
      fit: slot && ['top', 'bottom', 'onePiece', 'outer'].includes(slot) ? fit : undefined,
      metal: slot && METAL_SLOTS.includes(slot) ? metal : undefined,
      neckline: slot === 'top' || slot === 'onePiece' ? neckline : undefined,
      necklaceLength: category === 'necklace' ? necklaceLength : undefined,
      sizeLabel: opt(sizeLabel),
      brand: opt(brand),
      priceRm: priceN,
      purchasedAt: opt(purchasedAt),
      garmentMeasurements: sizeKind ? gm : undefined,
    } as ItemInput;
    setBusy(true);
    try {
      if (initial?.id !== undefined) {
        await updateItem(initial.id, input, photo);
        onSaved(initial.id);
      } else {
        const id = await addItem(input, photo ?? undefined);
        setAdded(itemName(tt, { category, colours: [colour] }));
        setError(null);
        reset();
        window.scrollTo(0, 0);
        onSaved(id);
      }
      if (photo) void keepStorage();
    } catch {
      setError(t('wardrobe.saveError'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate>
      {added ? (
        <p role="status" className="mb-4 rounded-2xl bg-soft p-4 text-sm font-semibold text-accent" data-testid="added">
          {t('wardrobe.added', { name: added })}
        </p>
      ) : null}

      <h2 className="font-display text-lg text-ink">{t('wardrobe.step.category')}</h2>
      {!initial ? (
        <>
          <p className="mt-1 text-xs text-muted">{t('wardrobe.basics')}</p>
          <div className="mt-2 grid grid-cols-3 gap-2" data-testid="basics">
            {BASICS.map((id) => (
              <KindTile key={id} id={id} label={kindName(tt, id)} side={side} pressed={category === id} onClick={() => setCategory(id)} />
            ))}
          </div>
        </>
      ) : null}
      <details className="mt-3" open={!!initial}>
        <summary className="min-h-11 cursor-pointer py-3 text-sm text-accent">{t('wardrobe.allCategories')}</summary>
        {SLOTS.map((slot) => (
          <div key={slot} className="mt-4">
            <p className="text-sm font-semibold text-ink">{tt(`slot.${slot}`)}</p>
            <div className="mt-1 grid grid-cols-3 gap-2">
              {CATALOG_IDS.filter((id) => ITEM_META[id].slot === slot).map((id) => (
                <KindTile key={id} id={id} label={kindName(tt, id)} side={side} pressed={category === id} onClick={() => setCategory(id)} />
              ))}
            </div>
          </div>
        ))}
      </details>

      <h2 className="mt-6 font-display text-lg text-ink">{t('wardrobe.step.colour')}</h2>
      <div className="mt-2 flex flex-wrap gap-2" data-testid="main-colour">
        {COLOURS.map((c) => (
          <Chip key={c} pressed={colour === c} onClick={() => setColour(c)} swatch={COLOUR_HEX[c]}>
            {tt(`colour.${c}`)}
          </Chip>
        ))}
      </div>

      <h2 className="mt-6 font-display text-lg text-ink">{t('wardrobe.photo')}</h2>
      <p className="mt-1 text-xs text-muted">{t('wardrobe.photoHint')}</p>
      <div className="mt-2">
        {preview ? <img src={preview} alt="" className="mb-2 h-28 w-28 rounded-2xl object-cover" data-testid="photo-preview" /> : null}
        <FilePick
          key={photoKey}
          label={t(reading ? 'myInspo.saving' : photo || (initial?.photoId !== undefined && photo !== null) ? 'wardrobe.changePhoto' : 'wardrobe.pickPhoto')}
          accept="image/*"
          onPick={(f) => void pickPhoto(f)}
          testId="photo"
        />
        <ErrorText>{photoError ? t(photoError) : null}</ErrorText>
      </div>
      {initial?.photoId !== undefined && photo !== null ? (
        <button type="button" className="min-h-11 text-sm text-muted underline" onClick={() => setPhoto(null)}>
          {t('wardrobe.removePhoto')}
        </button>
      ) : null}

      <ErrorText>{error}</ErrorText>
      <button type="submit" className="btn-primary mt-5 w-full" disabled={busy || reading}>
        {initial ? t('common.save') : t('wardrobe.addButton')}
      </button>

      <button type="button" className="mt-4 min-h-11 text-sm text-accent underline" aria-expanded={more} onClick={() => setMore(!more)}>
        {more ? t('wardrobe.lessDetails') : t('wardrobe.moreDetails')}
      </button>

      {more ? (
        <div className="mt-2 space-y-5 pb-8" data-testid="more">
          <Field label={t('wardrobe.colour2')}>
            {COLOURS.map((c) => (
              <Chip key={c} pressed={colour2 === c} onClick={() => setColour2(toggle(colour2, c))} swatch={COLOUR_HEX[c]}>
                {tt(`colour.${c}`)}
              </Chip>
            ))}
          </Field>
          <Field label={t('wardrobe.pattern')}>
            {PATTERNS.map((p) => (
              <Chip key={p} pressed={pattern === p} onClick={() => setPattern(toggle(pattern, p))}>
                {tt(`pattern.${p}`)}
              </Chip>
            ))}
          </Field>
          <Field label={t('wardrobe.fabric')}>
            {FABRICS.map((f) => (
              <Chip key={f} pressed={fabric === f} onClick={() => setFabric(toggle(fabric, f))}>
                {tt(`fabric.${f}`)}
              </Chip>
            ))}
          </Field>
          <Field label={t('wardrobe.formality')} note={t('wardrobe.formalityHint')}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Chip key={n} pressed={formality === n} onClick={() => setFormality(toggle(formality, n))}>
                {String(n)}
              </Chip>
            ))}
          </Field>
          {meta && ['top', 'bottom', 'onePiece', 'outer'].includes(meta.slot) ? (
            <Field label={t('wardrobe.fit')}>
              {FITS.map((f) => (
                <Chip key={f} pressed={fit === f} onClick={() => setFit(toggle(fit, f))}>
                  {tt(`fit.${f}`)}
                </Chip>
              ))}
            </Field>
          ) : null}
          {meta && (meta.slot === 'top' || meta.slot === 'onePiece') ? (
            <Field label={t('wardrobe.neckline')}>
              {NECKLINES.map((n) => (
                <Chip key={n} pressed={neckline === n} onClick={() => setNeckline(toggle(neckline, n))}>
                  {tt(`neckline.${n}`)}
                </Chip>
              ))}
            </Field>
          ) : null}
          {meta && METAL_SLOTS.includes(meta.slot) ? (
            <Field label={t('wardrobe.metal')}>
              {METALS.map((m) => (
                <Chip key={m} pressed={metal === m} onClick={() => setMetal(toggle(metal, m))}>
                  {tt(`metal.${m}`)}
                </Chip>
              ))}
            </Field>
          ) : null}
          {category === 'necklace' ? (
            <Field label={t('wardrobe.necklaceLength')}>
              {NECKLACE_LENGTHS.map((n) => (
                <Chip key={n} pressed={necklaceLength === n} onClick={() => setNecklaceLength(toggle(necklaceLength, n))}>
                  {tt(`necklaceLength.${n}`)}
                </Chip>
              ))}
            </Field>
          ) : null}
          <div className="grid grid-cols-2 gap-3">
            <TextInput label={t('wardrobe.sizeLabel')} value={sizeLabel} onChange={setSizeLabel} testId="size-label" />
            <TextInput label={t('wardrobe.brand')} value={brand} onChange={setBrand} testId="brand" />
            <TextInput label={t('wardrobe.price')} value={price} onChange={setPrice} testId="price" type="number" />
            <TextInput label={t('wardrobe.purchasedAt')} value={purchasedAt} onChange={setPurchasedAt} testId="purchased-at" type="date" />
          </div>
          {sizeKind ? (
            <div>
              <p className="text-sm font-semibold text-ink">{t('wardrobe.garment')}</p>
              <p className="mt-1 text-xs text-muted">{t('wardrobe.garmentHint')}</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {DIMENSIONS[sizeKind].map((d) => (
                  <TextInput
                    key={d}
                    label={`${tt(`size.dim.${d}`)} (${unit})`}
                    value={measure[d] ?? ''}
                    onChange={(v) => setMeasure((m) => ({ ...m, [d]: v }))}
                    testId={`gm-${d}`}
                    type="number"
                  />
                ))}
              </div>
            </div>
          ) : null}
          <button type="submit" className="btn-primary w-full" disabled={busy || reading}>
            {initial ? t('common.save') : t('wardrobe.addButton')}
          </button>
        </div>
      ) : null}
    </form>
  );
}

function KindTile({ id, label, side, pressed, onClick }: { id: CatalogId; label: string; side: GarmentSide; pressed: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={pressed} onClick={onClick} className={`rounded-2xl p-1.5 text-left ${pressed ? 'bg-accent text-white' : 'bg-card text-ink'}`}>
      <GarmentPhoto catalog={id} side={side} className="aspect-square w-full" />
      <span className="block px-1 pt-1.5 pb-1 text-xs leading-snug">{label}</span>
    </button>
  );
}

function Field({ label, note, children }: { label: string; note?: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-ink">{label}</legend>
      {note ? <p className="mt-1 text-xs text-muted">{note}</p> : null}
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function TextInput({ label, value, onChange, testId, type = 'text' }: { label: string; value: string; onChange: (v: string) => void; testId: string; type?: string }) {
  return (
    <label className="block">
      <span className="text-xs text-muted">{label}</span>
      <input
        type={type}
        inputMode={type === 'number' ? 'decimal' : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 block min-h-11 w-full rounded-xl border border-line bg-paper px-2"
        data-testid={testId}
      />
    </label>
  );
}
