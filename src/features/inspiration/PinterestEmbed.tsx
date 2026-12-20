'use client';

import { useEffect, useRef } from 'react';

const SCRIPT_SRC = 'https://assets.pinterest.com/js/pinit.js';

declare global {
  interface Window {
    PinUtils?: { build: (el?: HTMLElement) => void };
  }
}

let loading: Promise<void> | null = null;

/** Loads Pinterest's official widget script once, only when the user asks to see an embed. */
function loadPinit(): Promise<void> {
  if (window.PinUtils) return Promise.resolve();
  if (!loading) {
    loading = new Promise<void>((resolve, reject) => {
      const s = document.createElement('script');
      s.src = SCRIPT_SRC;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        loading = null;
        reject(new Error('pinit'));
      };
      document.body.appendChild(s);
    });
  }
  return loading;
}

/** Official Pinterest embed for a pin or board link (shown on Pinterest's terms; nothing is copied). */
export function PinterestEmbed({ url, kind, label, onError }: { url: string; kind: 'pin' | 'board'; label: string; onError: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let cancelled = false;
    loadPinit()
      .then(() => {
        if (!cancelled && ref.current) window.PinUtils?.build(ref.current);
      })
      .catch(() => {
        if (!cancelled) onError();
      });
    return () => {
      cancelled = true;
    };
  }, [url, onError]);
  return (
    <div ref={ref} className="overflow-hidden" data-testid="pinterest-embed">
      {kind === 'pin' ? (
        <a data-pin-do="embedPin" data-pin-width="medium" href={url}>
          {label}
        </a>
      ) : (
        <a data-pin-do="embedBoard" data-pin-board-width="320" data-pin-scale-height="240" data-pin-scale-width="80" href={url}>
          {label}
        </a>
      )}
    </div>
  );
}
