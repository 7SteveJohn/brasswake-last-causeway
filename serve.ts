import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./game/', import.meta.url));
const mime: Record<string,string> = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json' };
const server = createServer((req,res)=>{
  try {
    const pathname = decodeURIComponent((req.url ?? '/').split('?')[0]);
    const path = normalize(join(root, pathname === '/' ? 'index.html' : pathname));
    if (!path.startsWith(root) || statSync(path).isDirectory()) throw new Error('missing');
    res.writeHead(200, {'content-type': mime[extname(path)] ?? 'application/octet-stream'});createReadStream(path).pipe(res);
  } catch { res.writeHead(404);res.end('Not found'); }
});
server.listen(Number(process.env.PORT ?? 8080), '127.0.0.1', ()=>console.log(`Brasswake at http://127.0.0.1:${process.env.PORT ?? 8080}`));
