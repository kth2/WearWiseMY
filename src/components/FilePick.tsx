'use client';

/** A picture (or file) button that looks like the rest of the app instead of the browser's own file field. */
export function FilePick({ label, chosen, accept, onPick, testId }: { label: string; chosen?: string; accept: string; onPick: (f: File | undefined) => void; testId?: string }) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-accent/50 bg-soft px-4 text-sm font-semibold text-accent focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent">
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 8h3l2-3h6l2 3h3v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z" />
      </svg>
      <span className="min-w-0 truncate">{chosen ?? label}</span>
      <input
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => onPick(e.target.files?.[0])}
        data-testid={testId}
      />
    </label>
  );
}
