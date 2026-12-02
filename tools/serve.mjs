import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

const files = new Map([
  ['/','index.html'],['/index.html','index.html'],['/style.css','style.css'],
  ...['ui','domain','engine','demo'].map(name => ['/src/'+name+'.mjs','src/'+name+'.mjs'])
]);
const types = {'html':'text/html; charset=utf-8','css':'text/css; charset=utf-8','mjs':'text/javascript; charset=utf-8'};

export function server() {
  return createServer(async (req,res) => {
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; connect-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
    if (!['GET','HEAD'].includes(req.method)) {
      res.writeHead(405,{Allow:'GET, HEAD'}).end();
      return;
    }
    const file = files.get(req.url?.split('?')[0]);
    if (!file) {
      res.writeHead(404).end();
      return;
    }
    try {
      const body = await readFile(new URL('../'+file,import.meta.url));
      res.writeHead(200,{'Content-Type':types[file.split('.').at(-1)],'Content-Length':body.length});
      res.end(req.method==='HEAD'?undefined:body);
    } catch {
      res.writeHead(500).end();
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const host = process.env.ROUTINE_HOST || '127.0.0.1';
  server().listen(Number(process.env.PORT ?? '4173'),host,function () {
    console.log('Routine Studio listening on ' + host + ':' + this.address().port);
  });
}
