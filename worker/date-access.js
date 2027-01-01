import {accessPage} from './access-page.js';
const COOKIE='love2027_session',LIFETIME=30*86400000,WINDOW=10*60000;
const error=(message,status)=>{throw Object.assign(new Error(message),{status})};
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))).map(n=>n.toString(16).padStart(2,'0')).join('');
const json=(value,status=200,extra={})=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra}});
const token=request=>(request.headers.get('Cookie')||'').split(';').map(p=>p.trim()).find(p=>p.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)||'';
function cookie(request,value,maxAge){const url=new URL(request.url),local=['127.0.0.1','localhost'].includes(url.hostname)&&url.protocol==='http:';return COOKIE+'='+value+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+maxAge+(local?'':'; Secure')}
function origin(request){const value=request.headers.get('Origin');if(value&&value!==new URL(request.url).origin)error('Этот источник не разрешён',403)}
export async function sessionUser(request,env){
 const value=token(request);if(!/^[a-f0-9]{64}$/.test(value))return null;
 const session=await env.DB.prepare('SELECT role FROM access_sessions WHERE token_hash=? AND expires_at>?').bind(await hash(value),Date.now()).first();
 return session?{id:'date-profile-'+session.role,role:session.role,name:session.role==='anya'?'Аня':'Рома',authMode:'dates'}:null;
}
export async function dateAccess(request,env){
 const url=new URL(request.url),path=url.pathname;
 try{
  if(path==='/api/access/login'){
   if(request.method!=='POST')return json({error:'Нужен ввод даты'},405);
   origin(request);
   const anya=String(env.APP_ACCESS_ANYA_CODE||'').replace(/\D/g,''),roma=String(env.APP_ACCESS_ROMA_CODE||'').replace(/\D/g,'');
   if(anya.length!==4||roma.length!==4||anya===roma)error('Вход пока настраивается. Попробуй чуть позже.',503);
   const raw=await request.text();if(raw.length>200)error('Проверь введённую дату',400);
   let input;try{input=JSON.parse(raw)}catch{error('Проверь введённую дату',400)}
   if(!input||typeof input!=='object')error('Проверь введённую дату',400);
   const code=String(input.code||'').replace(/\D/g,''),now=Date.now(),bucket=await hash(request.headers.get('CF-Connecting-IP')||'local');
   const attempt=await env.DB.prepare('INSERT INTO access_attempts(bucket,attempts,window_start) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN window_start<? THEN 1 ELSE attempts+1 END, window_start=CASE WHEN window_start<? THEN ? ELSE window_start END RETURNING attempts').bind(bucket,now,now-WINDOW,now-WINDOW,now).first();
   if(attempt.attempts>10)return json({error:'Слишком много попыток. Попробуй через 10 минут.'},429,{'Retry-After':'600'});
   const role=code.length===4?(code===anya?'anya':code===roma?'roma':null):null;if(!role)error('Эта дата не подошла. Попробуй ещё раз.',401);
   const value=crypto.randomUUID().replace(/-/g,'')+crypto.randomUUID().replace(/-/g,'');
   await env.DB.batch([
    env.DB.prepare('DELETE FROM access_sessions WHERE expires_at<?').bind(now),
    env.DB.prepare('DELETE FROM access_attempts WHERE bucket=? OR window_start<?').bind(bucket,now-WINDOW),
    env.DB.prepare('INSERT INTO access_sessions(token_hash,role,created_at,expires_at) VALUES(?,?,?,?)').bind(await hash(value),role,now,now+LIFETIME)
   ]);
   return json({ok:true,role,name:role==='anya'?'Аня':'Рома'},200,{'Set-Cookie':cookie(request,value,LIFETIME/1000)});
  }
  if(path==='/api/access/logout'){
   if(request.method!=='POST')return json({error:'Нужно подтвердить выход'},405);
   origin(request);const value=token(request);
   if(value)await env.DB.prepare('DELETE FROM access_sessions WHERE token_hash=?').bind(await hash(value)).run();
   return json({ok:true},200,{'Set-Cookie':cookie(request,'',0)});
  }
  const user=await sessionUser(request,env);
  if(user)return {user};
  if(['/api/story','/api/chapter'].includes(path)&&(request.headers.get('Accept')||'').includes('text/html'))return Response.redirect(url.origin+'/',303);
  if(path.startsWith('/api/'))return json({error:'Вход не выполнен'},401);
  if((request.headers.get('Accept')||'').includes('text/html')||path==='/'||path.endsWith('.html')||path.endsWith('/'))return new Response(request.method==='HEAD'?null:accessPage,{status:200,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'self' https://chatgpt.com"}});
  return new Response('Введи дату на главной странице',{status:401,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 }catch(e){return json({error:e.status?e.message:'Не удалось войти. Попробуй чуть позже.'},e.status||500)}
}
