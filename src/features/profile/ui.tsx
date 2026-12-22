'use client';

import type { ReactNode } from 'react';
import { useI18n } from '@/i18n/I18nProvider';

export function Chip({ pressed, onClick, children, swatch }: { pressed: boolean; onClick: () => void; children: ReactNode; swatch?: string }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm ${pressed ? 'border-accent bg-accent text-white' : 'border-line bg-card text-ink'}`}
    >
      {swatch ? <span aria-hidden="true" className="h-4 w-4 rounded-full border border-line" style={{ background: swatch }} /> : null}
      {children}
    </button>
  );
}

export function Section({ title, children, note }: { title: string; children: ReactNode; note?: string }) {
  return (
    <section className="mt-6">
      <h2 className="font-display text-lg text-ink">{title}</h2>
      {note ? <p className="mt-1 text-xs text-muted">{note}</p> : null}
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="mt-2 text-sm text-like">
      {children}
    </p>
  );
}

export interface FormProps {
  /** Called after a successful save. */
  onDone: () => void;
  /** Label of the main button (保存 / 保存并继续 / 完成). */
  doneLabel: string;
  /** Onboarding only: skip this step without saving. */
  onSkip?: () => void;
}

export function FormFooter({ doneLabel, onSkip, busy }: { doneLabel: string; onSkip?: () => void; busy?: boolean }) {
  const { t } = useI18n();
  return (
    <div className="sticky bottom-[56px] -mx-5 mt-8 flex flex-col gap-1 border-t border-line bg-paper px-5 pt-3 pb-2">
      <button type="submit" className="btn-primary w-full" disabled={busy}>
        {doneLabel}
      </button>
      {onSkip ? (
        <button type="button" onClick={onSkip} className="min-h-11 text-sm text-muted underline">
          {t('onboarding.skip')}
        </button>
      ) : null}
    </div>
  );
}

/** Parses a number typed by the user; empty → undefined, garbage → NaN. */
export function parseNumber(text: string): number | undefined {
  const s = text.trim().replace(',', '.');
  if (s === '') return undefined;
  return Number(s);
}
