'use client';

import { useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n';
import { withBase } from '@/lib/basePath';
import { backupFileName, deleteAll, exportAll, importAll, parseBackup, type BackupFile } from './backup';

export function DataControls() {
  const { t } = useI18n();
  const [withPhotos, setWithPhotos] = useState(false);
  const [note, setNote] = useState<{ key: MessageKey; vars?: Record<string, string | number> } | null>(null);
  const [pending, setPending] = useState<BackupFile | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function doExport() {
    const backup = await exportAll({ includePhotos: withPhotos });
    const blob = new Blob([JSON.stringify(backup, null, 1)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = backupFileName();
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setNote({ key: 'data.exported' });
  }

  async function pickFile(file: File | undefined) {
    setPending(null);
    if (!file) return;
    const r = parseBackup(await file.text());
    if (!r.ok) return setNote({ key: `data.importError.${r.error}` as MessageKey });
    setNote(null);
    setPending(r.backup);
  }

  async function doImport() {
    if (!pending) return;
    try {
      await importAll(pending);
      setPending(null);
      setNote({ key: 'data.imported' });
    } catch {
      setNote({ key: 'data.importFailed' });
    }
  }

  async function doDelete() {
    await deleteAll();
    window.location.href = withBase('/');
  }

  return (
    <section className="mx-5 mt-6 rounded-xl border border-line p-5" data-testid="data-controls">
      <h2 className="font-serif text-xl text-ink">{t('data.title')}</h2>
      <p className="mt-1 text-xs text-muted">{t('data.intro')}</p>

      <h3 className="mt-5 text-sm font-semibold text-ink">{t('data.export')}</h3>
      <label className="mt-2 flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" className="h-5 w-5" checked={withPhotos} onChange={(e) => setWithPhotos(e.target.checked)} data-testid="with-photos" />
        {t('data.withPhotos')}
      </label>
      <p className="text-xs text-muted">{t('data.noKey')}</p>
      <button type="button" className="btn-primary mt-2" onClick={() => void doExport()} data-testid="export">
        {t('data.exportButton')}
      </button>

      <h3 className="mt-6 text-sm font-semibold text-ink">{t('data.import')}</h3>
      <p className="mt-1 text-xs text-muted">{t('data.importHint')}</p>
      <input type="file" accept="application/json,.json" className="mt-2 block text-sm" onChange={(e) => void pickFile(e.target.files?.[0])} data-testid="import-file" />
      {pending ? (
        <div className="mt-3 rounded-md bg-card p-3 text-sm" data-testid="import-confirm">
          <p className="text-ink">{t('data.importConfirm', { date: pending.exportedAt.slice(0, 10) })}</p>
          <div className="mt-2 flex gap-3">
            <button type="button" className="btn-primary" onClick={() => void doImport()}>
              {t('data.importYes')}
            </button>
            <button type="button" className="min-h-11 px-3 text-sm text-muted underline" onClick={() => setPending(null)}>
              {t('data.cancel')}
            </button>
          </div>
        </div>
      ) : null}

      <h3 className="mt-6 text-sm font-semibold text-ink">{t('data.delete')}</h3>
      <p className="mt-1 text-xs text-muted">{t('data.deleteHint')}</p>
      {confirmDelete ? (
        <div className="mt-2 rounded-md bg-card p-3 text-sm" data-testid="delete-confirm">
          <p className="text-ink">{t('data.deleteConfirm')}</p>
          <div className="mt-2 flex gap-3">
            <button type="button" className="min-h-11 rounded-full bg-accent px-4 text-sm text-paper" onClick={() => void doDelete()}>
              {t('data.deleteYes')}
            </button>
            <button type="button" className="min-h-11 px-3 text-sm text-muted underline" onClick={() => setConfirmDelete(false)}>
              {t('data.cancel')}
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="mt-2 min-h-11 rounded-full border border-accent px-4 text-sm text-accent" onClick={() => setConfirmDelete(true)} data-testid="delete-all">
          {t('data.deleteButton')}
        </button>
      )}

      {note ? (
        <p role="status" className="mt-4 text-sm text-accent">
          {t(note.key, note.vars)}
        </p>
      ) : null}
    </section>
  );
}
