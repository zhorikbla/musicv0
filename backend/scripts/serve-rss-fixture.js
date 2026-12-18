import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const feed = await readFile(new URL('../test/fixtures/musnews.xml', import.meta.url));
const url = 'http://127.0.0.1:8787/musnews.xml';

createServer((request, response) => {
  if (request.method !== 'GET' || request.url !== '/musnews.xml') {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { 'Content-Type': 'application/rss+xml; charset=UTF-8' }).end(feed);
}).listen(8787, '127.0.0.1', () => console.log(url));
