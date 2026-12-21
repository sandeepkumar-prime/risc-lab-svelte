// Static server with single-page fallback: node serve.mjs <build dir> <port>
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
const [dir, port] = process.argv.slice(2);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.txt': 'text/plain' };
createServer(async (req, res) => {
	const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
	let f = join(dir, p);
	try {
		if (!(await stat(f)).isFile()) throw 0;
	} catch {
		f = join(dir, 'index.html');
	}
	res.writeHead(200, { 'content-type': types[extname(f)] ?? 'application/octet-stream' });
	res.end(await readFile(f));
}).listen(Number(port), () => console.log('serving', dir, port));
