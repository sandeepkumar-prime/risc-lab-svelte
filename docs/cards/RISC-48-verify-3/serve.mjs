// Static server with SPA fallback: node serve.mjs <root> <port>
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';

const [root, port] = process.argv.slice(2);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.woff2': 'font/woff2', '.png': 'image/png' };

createServer(async (req, res) => {
	const url = new URL(req.url, 'http://x');
	let p = normalize(join(root, decodeURIComponent(url.pathname)));
	if (!p.startsWith(normalize(root))) { res.writeHead(403); return res.end(); }
	try {
		const s = await stat(p);
		if (s.isDirectory()) p = join(p, 'index.html');
		await stat(p);
	} catch {
		p = join(root, 'index.html');
	}
	try {
		const body = await readFile(p);
		res.writeHead(200, { 'content-type': types[extname(p)] ?? 'application/octet-stream' });
		res.end(body);
	} catch {
		res.writeHead(404);
		res.end();
	}
}).listen(Number(port), '127.0.0.1', () => console.log(`serving ${root} on ${port}`));
