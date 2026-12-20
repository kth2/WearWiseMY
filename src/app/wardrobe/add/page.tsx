'use client';

import { Suspense } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useRouter, useSearchParams } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import { getDb } from '@/db/schema';
import { ItemForm } from '@/features/wardrobe/ItemForm';

function Inner() {
  const params = useSearchParams();
  const router = useRouter();
  const id = Number(params.get('id'));
  const editing = Number.isInteger(id) && id > 0;
  const item = useLiveQuery(async () => (editing ? ((await getDb().wardrobeItems.get(id)) ?? null) : null), [id, editing]);
  if (editing && item === undefined) return null;
  if (editing && item) return <ItemForm key={id} initial={item} onSaved={() => router.push(`/wardrobe/item/?id=${id}`)} />;
  return <ItemForm onSaved={() => undefined} />;
}

export default function AddItemPage() {
  const { t, ready } = useI18n();
  return (
    <main>
      <Suspense fallback={null}>
        <Title />
      </Suspense>
      <div className="px-5 pb-8">{ready ? <Suspense fallback={null}><Inner /></Suspense> : null}</div>
    </main>
  );

  function Title() {
    const params = useSearchParams();
    const editing = !!params.get('id');
    return <PageHeader title={t(editing ? 'wardrobe.editTitle' : 'wardrobe.addTitle')} backHref="/wardrobe/" />;
  }
}
