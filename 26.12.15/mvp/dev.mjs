import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { Readable } from 'node:stream';
import ask from './api/ask.mjs';

const port = Number(process.env.PORT || 3138);
const origin = `http://127.0.0.1:${port}`;
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

createServer(async (incoming, outgoing) => {
  try {
    const path = new URL(incoming.url, origin).pathname;
    if (path === '/api/ask') {
      const hasBody = !['GET', 'HEAD'].includes(incoming.method);
      const result = await ask.fetch(new Request(origin + path, {
        method: incoming.method,
        headers: incoming.headers,
        body: hasBody ? Readable.toWeb(incoming) : undefined,
        duplex: 'half',
      }));
      outgoing.writeHead(result.status, Object.fromEntries(result.headers));
      outgoing.end(await result.text());
      return;
    }

    const asset = path === '/' ? '/index.html' : path;
    const isPublic = ['/index.html', '/place-data.js'].includes(asset)
      || /^\/(img|fonts|goods)\/[\w./-]+$/.test(asset) && !asset.split('/').some((segment) => segment.startsWith('.'));
    const type = contentTypes[extname(asset)];
    if (!['GET', 'HEAD'].includes(incoming.method) || !isPublic || !type) {
      outgoing.writeHead(404).end();
      return;
    }
    const file = await readFile(new URL('.' + asset, import.meta.url));
    outgoing.writeHead(200, {'Content-Type': type, 'Content-Length': file.length});
    outgoing.end(incoming.method === 'HEAD' ? undefined : file);
  } catch (error) {
    outgoing.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
  }
}).listen(port, '127.0.0.1', () => console.log(origin));
