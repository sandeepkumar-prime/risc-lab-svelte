// usage: node spa-serve.mjs <dir> <port> : static server with index.html fallback (for the reference build)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const [dir, port] = process.argv.slice(2);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.png': 'image/png', '.woff2': 'font/woff2' };
createServer(async (req, res) => {
	const url = new URL(req.url, 'http://x');
	const p = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
	let file = join(dir, p);
	let body;
	try {
		body = await readFile(file);
	} catch {
		file = join(dir, 'index.html');
		body = await readFile(file);
	}
	res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
	res.end(body);
}).listen(Number(port), '127.0.0.1');
