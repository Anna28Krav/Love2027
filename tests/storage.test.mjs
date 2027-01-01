import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import worker from '../worker/index.js';
const db=new DatabaseSync(':memory:');
db.exec(await readFile(new URL('../drizzle/0000_new_chapter.sql',import.meta.url),'utf8'));
function prepare(sql){let p=[];return{bind(...v){p=v;return this},async first(){return db.prepare(sql).get(...p)||null},async all(){return{results:db.prepare(sql).all(...p)}},async run(){return{meta:{changes:db.prepare(sql).run(...p).changes}}}}}
const files=new Map();
const env={DB:{prepare,async batch(s){db.exec('BEGIN');try{const r=[];for(const q of s)r.push(await q.run());db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}},BUCKET:{async put(k,v){files.set(k,v)},async get(k){return files.has(k)?{body:files.get(k)}:null}},ASSETS:{fetch:()=>new Response('static')}};
const roles={anya:['a','anna611552@gmail.com'],roma:['r','roma@example.test'],guest:['g','other@example.test']};
async function call(path,method='GET',data=null,role='anya',extra={}){
 const h=new Headers(extra);if(role){h.set('oai-authenticated-user-id',roles[role][0]);h.set('oai-authenticated-user-email',roles[role][1])}
 const response=await worker.fetch(new Request('https://site.test'+path,{method,headers:h,...(data===null?{}:{body:typeof data==='string'?data:JSON.stringify(data)})}),env);
 let value;try{value=await response.clone().json()}catch{value=await response.text()}return{status:response.status,value};
}
test('authentication and owner role',async()=>{assert.equal((await call('/api/entries','GET',null,null)).status,401);assert.equal((await call('/api/me')).value.role,'anya')});
test('partner invitation is single-use and membership is bounded',async()=>{const invite=await call('/api/invite','POST',{});assert.equal(new URL(invite.value.url).hash,'');const token=new URL(invite.value.url).searchParams.get('invite');assert.equal((await call('/api/join','POST',{token},'anya')).status,409);assert.equal((await call('/api/join','POST',{token},'roma')).status,200);assert.equal((await call('/api/join','POST',{token},'guest')).status,403);assert.equal((await call('/api/entries','GET',null,'guest')).status,403)});
let privateNote,sharedNote;
test('private notes stay private and shared notes cross devices',async()=>{privateNote=(await call('/api/entries','POST',{kind:'note',visibility:'private',data:{title:'Личное',text:'secret'}})).value.entry;sharedNote=(await call('/api/entries','POST',{kind:'note',visibility:'shared',data:{title:'Общее',text:'hello'}})).value.entry;const list=(await call('/api/entries','GET',null,'roma')).value.entries;assert(!list.some(e=>e.id===privateNote.id));assert(list.some(e=>e.id===sharedNote.id))});
test('both diaries start with three shared pages, each author can edit and later choose personal access',async()=>{
 const list=(await call('/api/entries')).value.entries;
 const defaults=list.filter(e=>e.kind==='note'&&e.data.starter);
 assert.equal(defaults.length,6);
 for(const role of ['anya','roma'])assert.deepEqual(defaults.filter(e=>e.author===role).map(e=>e.data.template).sort(),['answers','change','keep']);
 assert(defaults.every(e=>e.visibility==='shared'&&!e.data.draft));
 const roma=defaults.find(e=>e.author==='roma'&&e.data.template==='keep');
 assert.equal((await call('/api/entries','POST',{...roma,data:{...roma.data,text:'Ромина запись'}})).status,403);
 const edited=await call('/api/entries','POST',{...roma,data:{...roma.data,text:'Ромина запись'}},'roma');
 assert.equal(edited.status,200);assert.equal(edited.value.entry.author,'roma');
 const personal=await call('/api/entries','POST',{...edited.value.entry,visibility:'private'},'roma');
 assert.equal(personal.status,200);
 assert(!(await call('/api/entries')).value.entries.some(e=>e.id===roma.id));
 assert.equal((await call('/api/entries','GET',null,'roma')).value.entries.find(e=>e.id===roma.id).data.text,'Ромина запись');
});
test('another author cannot overwrite and stale updates conflict',async()=>{assert.equal((await call('/api/entries','POST',{...sharedNote,data:{text:'hijack'}},'roma')).status,403);const ok=await call('/api/entries','POST',{...sharedNote,data:{title:'updated'}});assert.equal(ok.status,200);assert.equal((await call('/api/entries','POST',{...sharedNote,data:{title:'stale'}})).status,409)});
test('shared goals can be marked by either partner',async()=>{const e=(await call('/api/entries','POST',{kind:'goal',data:{title:'План'}})).value.entry;const r=await call('/api/status','POST',{id:e.id,status:'done'},'roma');assert.equal(r.value.entry.data.status,'done');assert.equal(r.value.entry.author,'anya')});
test('votes preserve independent consent',async()=>{const e=(await call('/api/entries','POST',{kind:'rule',data:{title:'Предложение',votes:{}}})).value.entry;await call('/api/rule-vote','POST',{id:e.id,value:true});const r=await call('/api/rule-vote','POST',{id:e.id,value:true},'roma');assert.deepEqual(r.value.entry.data.votes,{anya:true,roma:true})});
test('capsule text and media are inaccessible before date',async()=>{const media=await call('/api/upload','POST','bytes','anya',{'Content-Type':'image/png','X-File-Name':'test.png'});assert.equal(media.status,200);const id=media.value.id;const capsule=(await call('/api/entries','POST',{kind:'capsule',visibility:'shared',data:{title:'Будущее',text:'future secret',files:[id],sealed:true,openAt:'2099-12-31'}})).value.entry;const list=(await call('/api/entries','GET',null,'roma')).value.entries;const c=list.find(e=>e.id===capsule.id);assert.equal(c.data.locked,true);assert.equal(c.data.text,undefined);assert(!list.some(e=>e.id===id));assert.equal((await call('/api/file/'+id,'GET',null,'roma')).status,404);assert.equal((await call('/api/file/'+id)).status,200)});
test('cross-origin mutations and active uploads are rejected',async()=>{assert.equal((await call('/api/entries','POST',{kind:'wish',data:{title:'x'}},'anya',{Origin:'https://evil.test'})).status,403);assert.equal((await call('/api/upload','POST','<svg/>','anya',{'Content-Type':'image/svg+xml'})).status,415)});
test('partner cannot attach a private foreign file to make it public',async()=>{const f=(await call('/api/upload','POST','private bytes','anya',{'Content-Type':'image/png'})).value;const out=await call('/api/entries','POST',{kind:'note',visibility:'shared',data:{title:'attempt',files:[f.id]}},'roma');assert.equal(out.status,403)});
test('both answer branches persist even if notification fails',async()=>{
 const original=globalThis.fetch;globalThis.fetch=async()=>Response.json({success:false,message:'Activation required'});
 try{for(const answer of ['yes','no']){const r=await call('/api/reply','POST',{answer,text:'test'},'roma');assert.equal(r.status,200);assert.equal(r.value.entry.data.answer,answer);assert.equal(r.value.mailState,'activation_required')}const saved=(await call('/api/entries')).value.entries.find(e=>e.id==='reply-roma');assert.equal(saved.data.answer,'no')}finally{globalThis.fetch=original}
});
test('moving a shared plan keeps its history and accepts the partner action',async()=>{
 const e=(await call('/api/entries','POST',{kind:'goal',data:{title:'Поездка',month:2}})).value.entry;
 const moved=await call('/api/status','POST',{id:e.id,status:'moved',month:6},'roma');
 assert.equal(moved.status,200);assert.equal(moved.value.entry.data.month,6);assert.equal(moved.value.entry.data.movedFrom,2);assert.equal(moved.value.entry.data.moves.length,1);
 assert.equal((await call('/api/status','POST',{id:e.id,status:'moved',month:20},'roma')).status,400);
 const done=await call('/api/status','POST',{id:e.id,status:'done'},'roma');assert.ok(done.value.entry.data.completedAt);
});
test('custom globe ideas are shared records with author control',async()=>{
 const e=(await call('/api/entries','POST',{kind:'idea',data:{title:'Наш вечер',category:'dates'}})).value.entry;
 assert.ok((await call('/api/entries','GET',null,'roma')).value.entries.some(r=>r.id===e.id));
 assert.equal((await call('/api/entries','POST',{...e,data:{title:'rewrite'}},'roma')).status,403);
});
test('local preview saves answers without sending real mail',async()=>{
 const original=globalThis.fetch;env.PREVIEW_DISABLE_MAIL=true;
 globalThis.fetch=async()=>{throw new Error('Preview must not contact mail providers')};
 try{const r=await call('/api/reply','POST',{answer:'yes',text:''});assert.equal(r.status,200);assert.equal(r.value.mailState,'pending')}
 finally{delete env.PREVIEW_DISABLE_MAIL;globalThis.fetch=original}
});

test('personal and extra ornaments persist with their exact sheet and position',async()=>{
 for(const [sheet,toy] of [[4,0],[4,3],[17,15],[18,0],[18,15],[19,0],[19,20],[9,8],[16,15]]){
  const saved=await call('/api/entries','POST',{kind:'ornament',data:{title:'Игрушка',sheet,toy,x:34,y:62}});assert.equal(saved.status,200);
  const shared=(await call('/api/entries','GET',null,'roma')).value.entries.find(e=>e.id===saved.value.entry.id);
  assert.deepEqual([shared.data.sheet,shared.data.toy,shared.data.x,shared.data.y],[sheet,toy,34,62]);
 }
 for(const [sheet,toy] of [[4,4],[9,9],[17,16],[18,16],[19,21],[999,0]])assert.equal((await call('/api/entries','POST',{kind:'ornament',data:{sheet,toy}})).status,400);
});

test('independent shared notes and rules can be removed and restored only by their author',async()=>{
 for(const kind of ['shared_note','rule']){
  const created=(await call('/api/entries','POST',{kind,visibility:'shared',data:{title:'Отдельная запись',text:'Наше предложение'}})).value.entry;
  assert.equal(created.kind,kind);
  assert.equal((await call('/api/entries','POST',{...created,data:{...created.data,archived:true}},'roma')).status,403);
  const archived=(await call('/api/entries','POST',{...created,data:{...created.data,archived:true}})).value.entry;
  assert(!(await call('/api/entries','GET',null,'roma')).value.entries.some(e=>e.id===created.id));
  const restored=await call('/api/entries','POST',{...archived,data:{...created.data,archived:false}});
  assert.equal(restored.status,200);assert.equal(restored.value.entry.data.text,'Наше предложение');
  assert((await call('/api/entries','GET',null,'roma')).value.entries.some(e=>e.id===created.id));
 }
});

test('month events preserve media, stickers and author control across devices',async()=>{
 const file=(await call('/api/upload','POST','month photo','anya',{'Content-Type':'image/png'})).value;
 const data={month:7,title:'Под звёздами',text:'Наш вечер у костра',mood:'Счастливо',files:[file.id],stickers:[{toy:5,sheet:16}]};
 const created=await call('/api/entries','POST',{kind:'month_entry',visibility:'shared',data});assert.equal(created.status,200);
 const shared=(await call('/api/entries','GET',null,'roma')).value.entries.find(e=>e.id===created.value.entry.id);assert.deepEqual(shared.data,data);
 assert.equal((await call('/api/file/'+file.id,'GET',null,'roma')).status,200);
 assert.equal((await call('/api/entries','POST',{...shared,data:{...data,text:'rewrite'}},'roma')).status,403);
});

test('no-card private storage preserves per-profile permissions and refuses quota failures without ghost records',async()=>{
 const original=globalThis.fetch,objects=new Map(),requests=[];let rejectUpload=false;
 Object.assign(env,{APP_FILE_STORAGE:'supabase',SUPABASE_URL:'https://test-storage.supabase.co',SUPABASE_STORAGE_KEY:'sb_secret_fake-integration-only',SUPABASE_STORAGE_BUCKET:'love-2027-files'});
 globalThis.fetch=async(url,options)=>{
  requests.push({url,method:options.method});assert.equal(options.headers.apikey,env.SUPABASE_STORAGE_KEY);
  const id=new URL(url).pathname.split('/').pop();
  if(options.method==='POST'){
   if(rejectUpload)return Response.json({message:'quota; '+env.SUPABASE_STORAGE_KEY},{status:413});
   objects.set(id,options.body);return Response.json({Key:id});
  }
  return objects.has(id)?new Response(objects.get(id)):Response.json({statusCode:'404'},{status:400});
 };
 try{
  const uploaded=await call('/api/upload','POST','private recording','anya',{'Content-Type':'audio/ogg'});assert.equal(uploaded.status,200);const id=uploaded.value.id;
  assert.equal(uploaded.value.url,'/api/file/'+id);assert(!JSON.stringify(uploaded.value).includes(env.SUPABASE_STORAGE_KEY));
  const before=requests.length;assert.equal((await call('/api/file/'+id,'GET',null,'roma')).status,404);assert.equal(requests.length,before);
  assert.equal((await call('/api/file/'+id)).value,'private recording');
  const parent=(await call('/api/entries','POST',{kind:'shared_note',visibility:'shared',data:{title:'Для двоих',files:[id]}})).value.entry;
  const shared=await call('/api/file/'+id,'GET',null,'roma');assert.equal(shared.status,200);assert.equal(shared.value,'private recording');
  assert(requests.at(-1).url.includes('/object/authenticated/'));
  await call('/api/entries','POST',{...parent,visibility:'private'});assert.equal((await call('/api/file/'+id,'GET',null,'roma')).status,404);
  const count=()=>db.prepare("SELECT COUNT(*) AS n FROM entries WHERE kind='media'").get().n;
  const priorCount=count();rejectUpload=true;
  const failed=await call('/api/upload','POST','too much','anya',{'Content-Type':'image/png'});assert.equal(failed.status,503);assert.equal(count(),priorCount);assert(!JSON.stringify(failed.value).includes(env.SUPABASE_STORAGE_KEY));
 }finally{globalThis.fetch=original;for(const k of ['APP_FILE_STORAGE','SUPABASE_URL','SUPABASE_STORAGE_KEY','SUPABASE_STORAGE_BUCKET'])delete env[k]}
});
