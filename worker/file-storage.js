// Optional private Storage backend for self-hosting without an R2 subscription.
// The browser still uses /api/file; its existing per-entry access check runs first.
const unavailable=()=>Object.assign(new Error('Хранилище файлов недоступно. Проверь настройки или возобнови проект Supabase.'),{status:503});
export function attachmentStore(env,transport=fetch){
 if(!env.APP_FILE_STORAGE||env.APP_FILE_STORAGE==='r2'){
  if(!env.BUCKET)throw unavailable();
  return env.BUCKET;
 }
 if(env.APP_FILE_STORAGE!=='supabase')throw unavailable();
 let base;
 try{base=new URL(env.SUPABASE_URL)}catch{throw unavailable()}
 const key=env.SUPABASE_STORAGE_KEY||'',bucket=env.SUPABASE_STORAGE_BUCKET||'love-2027-files';
 if(base.protocol!=='https:'||!base.hostname.endsWith('.supabase.co')||base.username||base.password||base.search||base.hash||base.pathname!=='/'||!key||key.startsWith('sb_publishable_')||!/^[a-zA-Z0-9_-]{1,100}$/.test(bucket))throw unavailable();
 const headers=()=>({apikey:key,...(key.startsWith('eyJ')?{Authorization:'Bearer '+key}:{})});
 function objectPath(id){if(!/^[a-zA-Z0-9_-]{1,100}$/.test(id))throw unavailable();return encodeURIComponent(bucket)+'/'+encodeURIComponent(id)}
 async function request(path,options){
  try{return await transport(new URL('/storage/v1/object/'+path,base).href,{...options,redirect:'error',signal:AbortSignal.timeout(60000)})}catch{throw unavailable()}
 }
 return {
  async put(id,bytes,options={}){
   const response=await request(objectPath(id),{method:'POST',headers:{...headers(),'Content-Type':options.httpMetadata?.contentType||'application/octet-stream','x-upsert':'false'},body:bytes});
   if(!response.ok)throw unavailable();
   await response.body?.cancel();
  },
  async get(id){
   const response=await request('authenticated/'+objectPath(id),{method:'GET',headers:headers()});
   if(response.ok)return{body:response.body};
   let error;try{error=await response.json()}catch{}
   if(response.status===404||String(error?.statusCode)==='404'||error?.code==='NoSuchKey')return null;
   throw unavailable();
  }
 };
}
