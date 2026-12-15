import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import ask from './api/ask.mjs';

const host = '127.0.0.1';
const port = Number(process.env.PORT || 3139);
const page = await readFile(new URL('./index.html', import.meta.url));

createServer(async (incoming, outgoing) => {
  const path = new URL(incoming.url, 'http://localhost').pathname;

  if (path === '/api/ask') {
    const hasBody = !['GET', 'HEAD'].includes(incoming.method);
    const request = new Request(`http://${host}:${port}/api/ask`, {
      method: incoming.method,
      headers: incoming.headers,
      body: hasBody ? Readable.toWeb(incoming) : undefined,
      duplex: 'half',
    });
    let result;
    try {
      result = await ask.fetch(request);
    } catch {
      result = Response.json({ error: '서버가 요청을 처리하지 못했어요.' }, { status: 500 });
    }
    outgoing.writeHead(result.status, Object.fromEntries(result.headers));
    outgoing.end(await result.text());
    return;
  }

  if (incoming.method === 'GET' && ['/', '/index.html'].includes(path)) {
    outgoing.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    outgoing.end(page);
    return;
  }

  outgoing.writeHead(404).end();
}).listen(port, host, () => console.log(`http://${host}:${port}`));
