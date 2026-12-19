/**
 * Sub-path the app is served under, e.g. "/WearWiseMY" on GitHub Pages; empty locally.
 * next/link and the router add it automatically; plain URLs (img src, service worker) use withBase().
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export function withBase(path: string): string {
  return `${BASE_PATH}${path}`;
}
