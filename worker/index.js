import {attachmentStore} from './file-storage.js';
import {privatePages} from './private-pages.js';
import {dateAccess,sessionUser} from './date-access.js';
import {ensureJournalDefaults} from './journal-defaults.js';
const OWNER_EMAIL='anna611552@gmail.com';
const TYPES=new Set(['month_entry','shared_note','note','goal','rule','wish','ornament','memory','capsule','dream','event','reaction','comment','setting','reply','media','spark','idea']);
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))).map(x=>x.toString(16).padStart(2,'0')).join('');
const now=()=>new Date().toISOString();
async function body(request){const text=await request.text();if(text.length>180000)fail('Запись слишком большая',413);try{return JSON.parse(text)}catch{fail('Не удалось прочитать запись')}}
async function user(request,env){
 if(env.APP_AUTH_MODE==='dates'){const current=await sessionUser(request,env);if(!current)fail('Вход не выполнен',401);return current}
 const id=request.headers.get('oai-authenticated-user-id'),email=request.headers.get('oai-authenticated-user-email')||'';
 if(!id)fail('Войди, чтобы открыть наши записи',401);
 if(email.toLowerCase()===OWNER_EMAIL){await env.DB.prepare('INSERT OR IGNORE INTO members(user_id,role,created_at) VALUES(?,?,?)').bind(id,'anya',now()).run();return{id,role:'anya',name:'Аня'};}
 const member=await env.DB.prepare('SELECT role FROM members WHERE user_id=?').bind(id).first();
 return{id,role:member?.role||null,name:member?.role==='roma'?'Рома':'Гость'};
}
function requireMember(u){if(!u.role)fail('Для нашей главы нужно приглашение',403)}
function readable(e,u){return e.author===u.role||e.visibility==='shared'}
function decode(row){return{...row,data:JSON.parse(row.data)}}
function futureLocked(e,u){return e.kind==='capsule'&&e.author!==u.role&&e.data.sealed&&e.data.openAt&&new Date(e.data.openAt+'T00:00:00+02:00').getTime()>Date.now()}
function fileReadable(file,rows,u){return file.author===u.role||rows.some(parent=>parent.kind!=='media'&&!parent.data.archived&&readable(parent,u)&&!futureLocked(parent,u)&&((parent.data.files||[]).includes(file.id)||parent.data.customFile===file.id))}
async function entry(env,id){return env.DB.prepare('SELECT * FROM entries WHERE id=?').bind(id).first()}
async function saveEntry(env,u,input){
 if(!TYPES.has(input.kind)||input.kind==='media')fail('Неизвестный раздел');
 const id=input.id||crypto.randomUUID();if(!/^[a-zA-Z0-9_-]{1,100}$/.test(id))fail('Некорректная запись');
 const existing=await entry(env,id);
 if(existing&&existing.author!==u.role)fail('Редактировать запись может её автор',403);
 if(existing&&Number(input.version)!==existing.version)fail('Запись изменилась на другом устройстве. Обнови её перед сохранением.',409);
 if(!input.data||typeof input.data!=='object'||Array.isArray(input.data))fail('Пустая запись');
 if(input.kind==='ornament'){
  if(input.data.sheet!=null&&![9,16,17,18,19,4].includes(input.data.sheet))fail('Неизвестное украшение');
  if(input.data.toy!=null&&(!Number.isInteger(input.data.toy)||input.data.toy<0||input.data.toy>=({9:9,16:16,17:16,18:16,19:21,4:4}[input.data.sheet||16]||0)))fail('Неизвестное украшение');
 }
 const refs=[...(Array.isArray(input.data.files)?input.data.files:[]),...(input.data.customFile?[input.data.customFile]:[])];
 if(refs.length){
  const rows=(await env.DB.prepare('SELECT * FROM entries').all()).results.map(decode);
  for(const id of refs){const file=rows.find(e=>e.id===id&&e.kind==='media');if(!file||!fileReadable(file,rows,u))fail('Вложение недоступно',403);}
 }
 const visibility=input.visibility==='private'?'private':'shared',data=JSON.stringify(input.data);
 if(data.length>150000)fail('Добавь большой файл через вложения',413);
 if(existing){
  const result=await env.DB.prepare('UPDATE entries SET data=?,visibility=?,version=version+1,updated_at=? WHERE id=? AND version=?').bind(data,visibility,now(),id,existing.version).run();
  if(result.meta?.changes===0)fail('Запись уже обновлена. Открой её заново.',409);
 }else await env.DB.prepare('INSERT INTO entries(id,kind,author,visibility,data,updated_at) VALUES(?,?,?,?,?,?)').bind(id,input.kind,u.role,visibility,data,now()).run();
 if(input.data.files?.length){
  for(const file of input.data.files||[]){
   if(typeof file!=='string')continue;
   await env.DB.prepare('UPDATE entries SET visibility=?,updated_at=? WHERE id=? AND kind=? AND author=?').bind(visibility,now(),file,'media',u.role).run();
  }
 }
 return decode(await entry(env,id));
}
async function sendReply(env,e){
 if(env.PREVIEW_DISABLE_MAIL===true)return 'pending';
 const payload={name:'Наша новая глава',answer:e.data.answer==='yes'?'Да, попробуем':'Пока не готов',message:String(e.data.text||''),date:e.updated_at};
 try{
  let response;
  if(env.RESEND_API_KEY&&env.MAIL_FROM){
   response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:env.MAIL_FROM,to:[OWNER_EMAIL],subject:'Ответ на наше письмо',text:Object.values(payload).join('\n\n')})});
   return response.ok?'sent':'pending';
  }
  response=await fetch('https://formsubmit.co/ajax/'+OWNER_EMAIL,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({...payload,_subject:(e.author==='anya'?'Ответ Ани':e.author==='roma'?'Ответ Ромы':'Уведомление')+' — наша новая глава',_url:e.siteUrl||'https://anya-roma-novaya-glava.anna611552.chatgpt.site',_template:'table'})});
  const result=await response.json();
  if(/activat|confirm/i.test(result.message||''))return'activation_required';
  if(!response.ok||!['true',true].includes(result.success))return'pending';
  return'accepted';
 }catch{return'pending'}
}
export async function api(request,env){
 const url=new URL(request.url),p=url.pathname;
 if(request.method!=='GET'&&request.method!=='HEAD'){
  const origin=request.headers.get('origin');
  if(origin&&origin!==url.origin&&origin!==env.ALLOWED_ORIGIN)fail('Этот источник не разрешён',403);
 }
 const u=await user(request,env);
 const expected=request.headers.get('X-Expected-Role');if(expected&&expected!==u.role)fail('Вход не выполнен',401);
 if(p==='/api/me')return json({...u,email:u.role==='anya'?OWNER_EMAIL:undefined});
 if(p==='/api/join'&&request.method==='POST'){
  if(u.role)fail('Этот аккаунт уже подключён. Для Ромы нужен его собственный аккаунт.',409);
  const input=await body(request),hash=await digest(String(input.token||''));
  const invitation=await env.DB.prepare('SELECT * FROM invites WHERE token_hash=? AND used_by IS NULL AND expires_at>?').bind(hash,now()).first();
  if(!invitation)fail('Приглашение уже использовано или истекло',403);
  const other=await env.DB.prepare('SELECT user_id FROM members WHERE role=?').bind('roma').first();
  if(other&&other.user_id!==u.id)fail('Партнёр уже подключён',403);
  await env.DB.batch([env.DB.prepare('UPDATE invites SET used_by=? WHERE id=? AND used_by IS NULL').bind(u.id,invitation.id),env.DB.prepare('INSERT OR IGNORE INTO members(user_id,role,created_at) VALUES(?,?,?)').bind(u.id,'roma',now())]);
  return json({ok:true,role:'roma'});
 }
 requireMember(u);
 if(p==='/api/mail-activate'&&request.method==='POST'){
  if(u.role!=='anya')fail('Подключить почту может Аня',403);
  const state=await sendReply(env,{data:{answer:'yes',text:'Подключение уведомлений для нашего личного сайта. Это проверка доставки, а не ответ Ромы.'},updated_at:now(),siteUrl:url.origin});
  return json({mailState:state});
 }
 if(p==='/api/mail-retry'&&request.method==='POST'){
  if(u.role!=='anya')fail('Повторить отправку может Аня',403);
  const pending=(await env.DB.prepare('SELECT * FROM mail_outbox WHERE state IN (?,?) ORDER BY created_at DESC LIMIT 10').bind('pending','activation_required').all()).results;
  let accepted=0;
  for(const item of pending){const row=await entry(env,item.entry_id);if(!row)continue;const state=await sendReply(env,{...decode(row),siteUrl:url.origin});await env.DB.prepare('UPDATE mail_outbox SET state=? WHERE id=?').bind(state,item.id).run();if(['accepted','sent'].includes(state))accepted++;}
  return json({accepted});
 }
 if(p==='/api/invite'&&request.method==='POST'){
  if(u.role!=='anya')fail('Приглашение создаёт Аня',403);
  const token=crypto.randomUUID()+crypto.randomUUID(),id=crypto.randomUUID();
  await env.DB.prepare('INSERT INTO invites(id,token_hash,created_by,expires_at) VALUES(?,?,?,?)').bind(id,await digest(token),u.id,new Date(Date.now()+7*86400000).toISOString()).run();
  return json({url:url.origin+'/?invite='+token});
 }
 if(p==='/api/entries'&&request.method==='GET'){
  await ensureJournalDefaults(env);
  const rows=(await env.DB.prepare('SELECT * FROM entries ORDER BY updated_at DESC').all()).results.map(decode);
  return json({entries:rows.filter(e=>!e.data.archived&&(e.kind==='media'?fileReadable(e,rows,u):readable(e,u))).map(e=>futureLocked(e,u)?{...e,data:{title:e.data.title,openAt:e.data.openAt,sealed:true,locked:true}}:e)});
 }
 if(p==='/api/entries'&&request.method==='POST')return json({entry:await saveEntry(env,u,await body(request))});
 if(p.startsWith('/api/entries/')&&request.method==='DELETE'){
  const id=p.split('/').pop(),e=await entry(env,id);if(!e||e.author!==u.role)fail('Эта запись недоступна',403);
  await env.DB.prepare('DELETE FROM entries WHERE id=? AND author=?').bind(id,u.role).run();return json({ok:true});
 }
 if(p==='/api/rule-vote'&&request.method==='POST'){
  const input=await body(request),e=await entry(env,input.id);if(!e||e.kind!=='rule'||!readable(e,u))fail('Договорённость не найдена',404);
  const row=decode(e);row.data.votes={...row.data.votes,[u.role]:Boolean(input.value)};
  const r=await env.DB.prepare('UPDATE entries SET data=?,version=version+1,updated_at=? WHERE id=? AND version=?').bind(JSON.stringify(row.data),now(),e.id,e.version).run();
  if(r.meta?.changes===0)fail('Согласие изменилось. Обнови страницу и повтори.',409);
  return json({entry:decode(await entry(env,e.id))});
 }
 if(p==='/api/status'&&request.method==='POST'){
  const input=await body(request),row=await entry(env,input.id);
  if(!row||!readable(row,u)||!['goal','wish','dream'].includes(row.kind))fail('Этот план недоступен',403);
  if(!['planned','trying','done','moved'].includes(input.status))fail('Неизвестная отметка');
  const e=decode(row);e.data.status=input.status;e.data.statusBy=u.role;
  if(input.status==='moved'&&input.month!==undefined){if(!Number.isInteger(input.month)||input.month<0||input.month>11)fail('Выбери месяц');e.data.movedFrom=e.data.month;e.data.moves=[...(e.data.moves||[]),{from:e.data.month,to:input.month,at:now()}];e.data.month=input.month;}
  if(input.status==='done'){e.data.completedAt=now();e.data.completedEarly=e.kind==='goal'&&Number.isInteger(e.data.month)&&new Date().toLocaleDateString('en-CA',{timeZone:'Europe/Kyiv'}).slice(0,7)<'2027-'+String(e.data.month+1).padStart(2,'0');}else{delete e.data.completedAt;delete e.data.completedEarly;}
  const result=await env.DB.prepare('UPDATE entries SET data=?,version=version+1,updated_at=? WHERE id=? AND version=?').bind(JSON.stringify(e.data),now(),e.id,e.version).run();
  if(result.meta?.changes===0)fail('План уже изменился. Обнови страницу.',409);
  return json({entry:decode(await entry(env,e.id))});
 }
 if(p==='/api/upload'&&request.method==='POST'){
  const type=request.headers.get('content-type')||'',name=decodeURIComponent(request.headers.get('x-file-name')||'Файл');
  if(!/^(image\/(jpeg|png|webp|gif)|audio\/(mpeg|mp4|wav|x-wav|ogg|webm)|video\/(mp4|webm|quicktime))$/.test(type))fail('Поддерживаются фото, видео и аудио',415);
  const bytes=await request.arrayBuffer();if(bytes.byteLength>30*1024*1024)fail('Файл должен быть меньше 30 МБ',413);
  const id=crypto.randomUUID();
  await attachmentStore(env).put(id,bytes,{httpMetadata:{contentType:type}});
  await env.DB.prepare('INSERT INTO entries(id,kind,author,visibility,data,updated_at) VALUES(?,?,?,?,?,?)').bind(id,'media',u.role,'private',JSON.stringify({name:name.slice(0,200),type,size:bytes.byteLength}),now()).run();
  return json({id,url:'/api/file/'+id,name,type});
 }
 if(p.startsWith('/api/file/')&&request.method==='GET'){
  const e=await entry(env,p.split('/').pop());if(!e||e.kind!=='media')fail('Файл недоступен',404);
  const rows=(await env.DB.prepare('SELECT * FROM entries').all()).results.map(decode);
  if(!fileReadable(decode(e),rows,u))fail('Файл недоступен',404);
  const file=await attachmentStore(env).get(e.id);if(!file)fail('Файл не найден',404);
  return new Response(file.body,{headers:{'Content-Type':decode(e).data.type,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
 }
 if(p==='/api/reply'&&request.method==='POST'){
  const input=await body(request);if(!['yes','no'].includes(input.answer))fail('Сначала выбери ответ');
  const key='reply-'+u.role,existing=await entry(env,key);
  const e=await saveEntry(env,u,{id:key,kind:'reply',visibility:'shared',version:existing?.version,data:{answer:input.answer,text:String(input.text||'').slice(0,20000)}});
  const mailState=await sendReply(env,{...e,siteUrl:url.origin});
  await env.DB.prepare('INSERT INTO mail_outbox(id,entry_id,state,created_at) VALUES(?,?,?,?)').bind(crypto.randomUUID(),e.id,mailState,now()).run();
  return json({entry:e,mailState});
 }
 return json({error:'Не найдено'},404);
}
export default {async fetch(request,env){
 const path=new URL(request.url).pathname;
 if(env.APP_AUTH_MODE==='dates'){const gate=await dateAccess(request,env);if(gate instanceof Response)return gate}
 if(path==='/api/story'||path==='/api/chapter'){
  try{const current=await user(request,env);requireMember(current);const expected=request.headers.get('X-Expected-Role');if(expected&&expected!==current.role)return json({error:'Вход не выполнен'},401);return new Response(request.method==='HEAD'?null:privatePages[path==='/api/story'?'story':'chapter'].replace('__ENTRY_ROLE__',current.role),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff'}})}catch{return Response.redirect(new URL('/',request.url).href,303)}
 }
 if(path.startsWith('/api/')){
  try{return await api(request,env)}catch(e){return json({error:e.status?e.message:'Не удалось сохранить. Повтори чуть позже.'},e.status||500)}
 }
 const response=await env.ASSETS.fetch(request);
 if(env.APP_AUTH_MODE!=='dates')return response;
 const protectedResponse=new Response(response.body,response);protectedResponse.headers.set('Cache-Control','private, no-store');protectedResponse.headers.set('Vary','Cookie');return protectedResponse;
}};
