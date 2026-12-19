// Minimal static server for the exported app in out/ (used by `npm start` and Playwright).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve('out');
const PORT = Number(process.env.PORT ?? 3000);
// Optional sub-path, to try a GitHub Pages build locally: NEXT_PUBLIC_BASE_PATH=/WearWiseMY
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain',
};

async function resolveFile(urlPath) {
  let p = path.join(ROOT, decodeURIComponent(urlPath));
  if (!p.startsWith(ROOT)) return null;
  try {
    if ((await stat(p)).isDirectory()) p = path.join(p, 'index.html');
    await stat(p);
    return p;
  } catch {
    return null;
  }
}

createServer(async (req, res) => {
  let urlPath = new URL(req.url ?? '/', 'http://localhost').pathname;
  if (BASE) {
    if (!urlPath.startsWith(BASE)) {
      res.writeHead(404).end('Not found');
      return;
    }
    urlPath = urlPath.slice(BASE.length) || '/';
  }
  const file = (await resolveFile(urlPath)) ?? (await resolveFile('/404.html'));
  if (!file) {
    res.writeHead(404).end('Not found');
    return;
  }
  const status = file.endsWith('404.html') && !urlPath.startsWith('/404') ? 404 : 200;
  res.writeHead(status, {
    'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream',
    'Cache-Control': urlPath === '/sw.js' ? 'no-cache' : 'public, max-age=0',
  });
  res.end(await readFile(file));
}).listen(PORT, () => console.log(`Serving out/ on http://localhost:${PORT}`));
