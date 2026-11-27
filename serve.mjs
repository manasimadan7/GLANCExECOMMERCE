// Tiny static server for the Glance prototype: node glance-stylist/serve.mjs 5181
// Dev-only extra: POST /__save?path=assets/gen/<name>.png writes a generated PNG
// (used by tools/build-assets.html). Writes are restricted to assets/gen/.
import http from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const genDir = join(root, 'assets', 'gen') + sep;
const port = Number(process.argv[2] || 5181);
const types = {
  '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
};

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'POST' && url.pathname === '/__save') {
    const target = normalize(join(root, url.searchParams.get('path') || ''));
    if (!target.startsWith(genDir) || extname(target) !== '.png') { res.writeHead(403).end('bad path'); return; }
    const chunks = []; for await (const c of req) chunks.push(c);
    await mkdir(genDir, { recursive: true });
    await writeFile(target, Buffer.concat(chunks));
    res.writeHead(200).end('ok'); return;
  }
  const path = decodeURIComponent(url.pathname);
  const file = normalize(join(root, path.endsWith('/') ? path + 'index.html' : path));
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(body);
  } catch { res.writeHead(404).end('Not found'); }
}).listen(port, () => console.log(`Glance prototype on http://localhost:${port}`));
