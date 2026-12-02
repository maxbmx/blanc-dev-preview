import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');
const mime = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

const server = http.createServer((request, response) => {
  const requestPath = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
  const relativePath = requestPath === '/' ? 'index.html' : requestPath.slice(1);
  const filePath = path.resolve(root, relativePath);
  if (!filePath.startsWith(`${root}${path.sep}`)) {
    response.writeHead(403);
    response.end('Forbidden');
    return;
  }

  // Katalog /ageno/blog/ -> ageno/blog/index.html (jak GitHub Pages). Dopiero
  // gdy nie ma takiego pliku, wracamy do index.html (fallback SPA dla prototypu).
  const indexPath = path.join(filePath, 'index.html');
  fs.stat(filePath, (error, stats) => {
    const isFile = !error && stats.isFile();
    const isDirIndex = !isFile && fs.existsSync(indexPath);
    const target = isFile ? filePath : isDirIndex ? indexPath : path.join(root, 'index.html');
    fs.readFile(target, (readError, data) => {
      if (readError) {
        response.writeHead(500);
        response.end('Server error');
        return;
      }
      response.writeHead(200, { 'Content-Type': mime[path.extname(target)] ?? 'application/octet-stream' });
      response.end(data);
    });
  });
});

server.listen(4321, '127.0.0.1');
const stop = () => server.close(() => process.exit(0));
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
