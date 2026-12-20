import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const root = new URL('../dist/atlas/browser/', import.meta.url);
const mime = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.html': 'text/html; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain',
};

// Serve only the flat browser build, with an index fallback for client routes.
await readFile(new URL('index.html', root));
createServer(async (request, response) => {
  const path = request.url.split('?')[0];
  const name = /^\/[\w.-]+\.\w+$/.test(path) ? path.slice(1) : 'index.html';
  try {
    const bytes = await readFile(new URL(name, root));
    response.writeHead(200, {
      'Content-Type': mime[extname(name)] ?? 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    response.end(bytes);
  } catch {
    response.writeHead(404).end();
  }
}).listen(4300, '127.0.0.1', () => console.log('Atlas preview at http://127.0.0.1:4300'));
