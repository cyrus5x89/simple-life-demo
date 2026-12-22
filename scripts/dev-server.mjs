import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const docsDir = path.resolve(__dirname, '../docs');
const port = Number(process.env.PORT || 9299);
const host = '127.0.0.1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.woff2': 'font/woff2'
};

const SUBPATH = '/simple-life-demo';

http
  .createServer((req, res) => {
    let rawUrl = (req.url || '/').split('?')[0];
    if (rawUrl === SUBPATH || rawUrl.startsWith(`${SUBPATH}/`)) {
      rawUrl = rawUrl.slice(SUBPATH.length) || '/';
    }
    let decoded;
    try {
      decoded = decodeURIComponent(rawUrl);
    } catch {
      res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Bad request');
      return;
    }
    const safePath = path.normalize(decoded).replace(/^(\.\.(\/|\\|$))+/, '');
    let target = path.join(docsDir, safePath);

    if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
      target = path.join(target, 'index.html');
    } else if (!path.extname(target) && fs.existsSync(path.join(target, 'index.html'))) {
      target = path.join(target, 'index.html');
    }

    if ((target !== docsDir && !target.startsWith(`${docsDir}${path.sep}`)) || !fs.existsSync(target)) {
      const notFoundPage = path.join(docsDir, '404.html');
      if (fs.existsSync(notFoundPage) && !path.extname(safePath)) {
        res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
        fs.createReadStream(notFoundPage).pipe(res);
        return;
      }
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    const ext = path.extname(target).toLowerCase();
    res.writeHead(200, { 'content-type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(target).pipe(res);
  })
  .listen(port, host, () => {
    console.log(`Simple Life demo running at http://${host}:${port}/`);
  });
