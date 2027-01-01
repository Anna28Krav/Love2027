import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile,readdir} from 'node:fs/promises';
import worker from '../worker/index.js';
async function setup(){
 const db=new DatabaseSync(':memory:');
 for(const name of (await readdir(new URL('../drizzle/',import.meta.url))).filter(n=>n.endsWith('.sql')).sort())db.exec(await readFile(new URL('../drizzle/'+name,import.meta.url),'utf8'));
 function prepare(sql){let params=[];return{bind(...values){params=values;return this},async first(){return db.prepare(sql).get(...params)||null},async all(){return{results:db.prepare(sql).all(...params)}},async run(){return{meta:{changes:db.prepare(sql).run(...params).changes}}}}}
 const env={APP_AUTH_MODE:'dates',APP_ACCESS_ANYA_CODE:'01.02',APP_ACCESS_ROMA_CODE:'03.04',PREVIEW_DISABLE_MAIL:true,DB:{prepare,async batch(statements){db.exec('BEGIN');try{const out=[];for(const s of statements)out.push(await s.run());db.exec('COMMIT');return out}catch(e){db.exec('ROLLBACK');throw e}}},ASSETS:{fetch:async()=>new Response('protected story')},BUCKET:{}};
 async function call(path,{method='GET',data,cookie,ip='fixture',headers={}}={}){return worker.fetch(new Request('https://site.test'+path,{method,headers:{...headers,'CF-Connecting-IP':ip,...(cookie?{Cookie:cookie}:{}),...(data?{'Content-Type':'application/json'}:{})},...(data?{body:JSON.stringify(data)}:{})}),env)}
 async function login(code,ip){const response=await call('/api/access/login',{method:'POST',data:{code},ip});return{response,cookie:response.headers.get('Set-Cookie')?.split(';')[0]}}
 return{db,env,call,login};
}
test('the date gate protects HTML, direct image URLs and APIs, even with forged identity headers',async()=>{
 const {call}=await setup();
 const page=await call('/');assert.equal(page.status,200);assert.match(await page.text(),/Введи дату/);
 assert.equal((await call('/assets/family.png')).status,401);
 assert.equal((await call('/api/me',{headers:{'oai-authenticated-user-id':'owner','oai-authenticated-user-email':'anna611552@gmail.com'}})).status,401);
});
test('both date profiles have independent sessions and server-enforced private diaries',async()=>{
 const {call,login,db}=await setup(),anya=await login('01.02'),roma=await login('0304');
 assert.equal(anya.response.status,200);assert.equal(roma.response.status,200);assert.notEqual(anya.cookie,roma.cookie);
 assert.match(anya.response.headers.get('Set-Cookie'),/HttpOnly/);assert.match(anya.response.headers.get('Set-Cookie'),/Secure/);
 assert.equal((await (await call('/api/me',{cookie:anya.cookie})).json()).role,'anya');
 assert.equal((await (await call('/api/me',{cookie:roma.cookie})).json()).role,'roma');
 const own=await (await call('/api/entries',{method:'POST',cookie:anya.cookie,data:{kind:'note',author:'roma',visibility:'private',data:{title:'Личное Ани',text:'secret'}}})).json();
 assert.equal(own.entry.author,'anya');
 const shared=await (await call('/api/entries',{method:'POST',cookie:roma.cookie,data:{kind:'note',visibility:'shared',data:{title:'Рома поделился',text:'Общее'}}})).json();
 const rlist=await (await call('/api/entries',{cookie:roma.cookie})).json(),alist=await (await call('/api/entries',{cookie:anya.cookie})).json();
 assert(!rlist.entries.some(e=>e.id===own.entry.id));assert(alist.entries.some(e=>e.id===shared.entry.id));
 assert.equal((await call('/api/entries',{method:'POST',cookie:anya.cookie,data:{...shared.entry,data:{title:'Попытка изменить чужое'}}})).status,403);
 const asset=await call('/assets/family.png',{cookie:anya.cookie});assert.equal(asset.status,200);assert.equal(asset.headers.get('Cache-Control'),'private, no-store');
 const stored=db.prepare('SELECT token_hash FROM access_sessions').all();assert(stored.every(row=>!anya.cookie.includes(row.token_hash)&&!roma.cookie.includes(row.token_hash)));
});
test('logout revokes the session, and missing or identical codes fail closed',async()=>{
 const {call,login,env}=await setup(),session=await login('01.02');
 await call('/api/access/logout',{method:'POST',cookie:session.cookie,data:{}});
 assert.equal((await call('/api/me',{cookie:session.cookie})).status,401);
 env.APP_ACCESS_ROMA_CODE=env.APP_ACCESS_ANYA_CODE;assert.equal((await login('01.02')).response.status,503);
 env.APP_ACCESS_ROMA_CODE='';assert.equal((await login('01.02')).response.status,503);
});
test('date entry rejects cross-origin attempts and limits repeated guesses',async()=>{
 const {call,login,db}=await setup();
 assert.equal((await call('/api/access/login',{method:'POST',data:{code:'01.02'},headers:{Origin:'https://other.test'}})).status,403);
 for(let i=0;i<10;i++)assert.equal((await login('00.00','limited')).response.status,401);
 assert.equal((await login('01.02','limited')).response.status,429);
 db.prepare('UPDATE access_attempts SET window_start=?').run(Date.now()-11*60000);
 assert.equal((await login('01.02','limited')).response.status,200);
});

test('asset-first hosting can serve only the entry form; story HTML is behind authenticated API routes',async()=>{
 for(const path of ['../web/index.html','../web/new-year/index.html']){
  const html=await readFile(new URL(path,import.meta.url),'utf8');
  assert.match(html,/Введи дату/);assert.doesNotMatch(html,/id="seal"|id="diaries"|family-globe|src="app\.js/);
  assert.match(html,/location\.replace\('\/api\/story'\)/);
 }
 const {call,login}=await setup();
 assert.equal((await call('/api/chapter')).status,401);
 for(const path of ['/api/story','/api/chapter']){const response=await call(path,{headers:{Accept:'text/html'}});assert.equal(response.status,303);assert.equal(new URL(response.headers.get('Location')).pathname,'/')}
 const session=await login('03.04');
 const story=await call('/api/story',{cookie:session.cookie}),html=await story.text();
 assert.equal(story.status,200);assert.match(html,/id="seal"/);assert.match(html,/name="entry-role" content="roma"/);assert.doesNotMatch(html,/__ENTRY_ROLE__/);
 const chapter=await call('/api/chapter',{cookie:session.cookie});assert.equal(chapter.status,200);assert.match(await chapter.text(),/id="diaries"/);
 assert.equal((await call('/api/me',{cookie:session.cookie,headers:{'X-Expected-Role':'anya'}})).status,401);
 assert.equal((await call('/api/chapter',{cookie:session.cookie,headers:{'X-Expected-Role':'anya'}})).status,401);
});
