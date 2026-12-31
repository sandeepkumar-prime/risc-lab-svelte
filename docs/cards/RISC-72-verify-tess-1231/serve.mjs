// SPA static server: node serve.mjs <dir> <port>
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
const [dir, port] = [process.argv[2], Number(process.argv[3])];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
const fb = ['index.html', '200.html'].map((f) => join(dir, f)).find(existsSync);
http.createServer((q, r) => {
	const p = join(dir, normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)));
	const f = existsSync(p) && statSync(p).isFile() ? p : fb;
	r.writeHead(200, { 'content-type': T[extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
	r.end(readFileSync(f));
}).listen(port, '127.0.0.1');
