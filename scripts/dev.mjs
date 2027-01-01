import './sync-pages.mjs';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,readdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
const {default:worker}=await import('../worker/index.js');
try{process.loadEnvFile('.env')}catch(e){if(e.code!=='ENOENT')throw e}
await mkdir('.local/uploads',{recursive:true});
const db=new DatabaseSync('.local/preview.sqlite');
db.exec('CREATE TABLE IF NOT EXISTS preview_migrations (name TEXT PRIMARY KEY)');
for(const name of (await readdir('drizzle')).filter(n=>n.endsWith('.sql')).sort()){
 if(db.prepare('SELECT name FROM preview_migrations WHERE name=?').get(name))continue;
 const existing=name==='0000_new_chapter.sql'&&db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='members'").get();
 if(!existing)db.exec(await readFile('drizzle/'+name,'utf8'));
 db.prepare('INSERT INTO preview_migrations(name) VALUES(?)').run(name);
}
function prepare(sql){let params=[];return{bind(...values){params=values;return this},async first(){return db.prepare(sql).get(...params)||null},async all(){return{results:db.prepare(sql).all(...params)}},async run(){const result=db.prepare(sql).run(...params);return{meta:{changes:result.changes}}}}}
const DB={prepare,async batch(statements){db.exec('BEGIN');try{const out=[];for(const s of statements)out.push(await s.run());db.exec('COMMIT');return out}catch(e){db.exec('ROLLBACK');throw e}}};
const BUCKET={async put(id,bytes){await writeFile('.local/uploads/'+id,new Uint8Array(bytes))},async get(id){try{return{body:await readFile('.local/uploads/'+id)}}catch{return null}}};
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff':'font/woff','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.mp4':'video/mp4','.webm':'video/webm','.woff2':'font/woff2','.json':'application/json'};
const ASSETS={async fetch(req){try{let path=decodeURIComponent(new URL(req.url).pathname);if(path.endsWith('/'))path+='index.html';const root=resolve('web'),file=resolve(root,'.'+path);if(!file.startsWith(root+'/'))return new Response('Forbidden',{status:403});return new Response(await readFile(file),{headers:{'Content-Type':mime[extname(file)]||'application/octet-stream'}})}catch{return new Response('Not found',{status:404})}}};
const env={DB,BUCKET,ASSETS,PREVIEW_DISABLE_MAIL:true,APP_AUTH_MODE:process.env.APP_AUTH_MODE,APP_ACCESS_ANYA_CODE:process.env.APP_ACCESS_ANYA_CODE,APP_ACCESS_ROMA_CODE:process.env.APP_ACCESS_ROMA_CODE};
createServer(async(req,res)=>{
 try{
  const chunks=[];for await(const chunk of req)chunks.push(chunk);
  const headers=new Headers(req.headers);headers.set('oai-authenticated-user-id','local-anya');headers.set('oai-authenticated-user-email','anna611552@gmail.com');
  const request=new Request('http://'+req.headers.host+req.url,{method:req.method,headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Buffer.concat(chunks)})});
  const response=await worker.fetch(request,env);
  res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
 }catch(e){res.writeHead(500);res.end(String(e))}
}).listen(Number(process.env.PORT||process.argv[process.argv.indexOf('--port')+1]||3000),process.env.HOST||(process.env.SITES_MANAGED_LINUX_CONTAINER==='1'?'0.0.0.0':'127.0.0.1'),()=>console.log('Preview ready'));
