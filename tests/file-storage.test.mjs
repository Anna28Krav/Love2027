import test from 'node:test';
import assert from 'node:assert/strict';
import {attachmentStore} from '../worker/file-storage.js';
const config={APP_FILE_STORAGE:'supabase',SUPABASE_URL:'https://example-project.supabase.co',SUPABASE_STORAGE_KEY:'sb_secret_server-test-only',SUPABASE_STORAGE_BUCKET:'love-2027-files'};
test('existing R2 deployments keep their bound store and do not contact Supabase',()=>{
 const bucket={put(){},get(){}};assert.equal(attachmentStore({BUCKET:bucket}),bucket);assert.equal(attachmentStore({APP_FILE_STORAGE:'r2',BUCKET:bucket}),bucket);
});
test('server uploads raw bytes privately and streams authenticated downloads without exposing a key',async()=>{
 const requests=[],bytes=new Uint8Array([0,5,23,255]);
 const store=attachmentStore(config,async(url,options)=>{requests.push({url,options});return options.method==='POST'?Response.json({Key:'stored'}):new Response(bytes,{headers:{'Content-Type':'audio/ogg'}})});
 await store.put('file-123',bytes,{httpMetadata:{contentType:'audio/ogg'}});
 const object=await store.get('file-123');assert.deepEqual(new Uint8Array(await new Response(object.body).arrayBuffer()),bytes);
 assert.equal(requests[0].url,'https://example-project.supabase.co/storage/v1/object/love-2027-files/file-123');
 assert.equal(requests[0].options.headers.apikey,config.SUPABASE_STORAGE_KEY);
 assert.equal(requests[0].options.headers.Authorization,undefined);
 assert.equal(requests[0].options.headers['Content-Type'],'audio/ogg');
 assert.equal(requests[0].options.headers['x-upsert'],'false');assert.equal(requests[0].options.body,bytes);
 assert.equal(requests[1].url,'https://example-project.supabase.co/storage/v1/object/authenticated/love-2027-files/file-123');
 assert(!('url' in object));assert.equal(requests[1].options.redirect,'error');
});
test('legacy server key compatibility does not turn a missing private object into a public URL',async()=>{
 let headers;const store=attachmentStore({...config,SUPABASE_STORAGE_KEY:'eyJ.legacy-test-only.signature'},async(url,options)=>{headers=options.headers;return Response.json({statusCode:'404',error:'not_found'},{status:400})});
 assert.equal(await store.get('missing'),null);assert.equal(headers.Authorization,'Bearer eyJ.legacy-test-only.signature');
});
test('provider errors and network failures return a safe retryable message without upstream secrets',async()=>{
 for(const transport of [async()=>Response.json({message:config.SUPABASE_STORAGE_KEY},{status:403}),async()=>{throw Error(config.SUPABASE_STORAGE_KEY)}]){
  const store=attachmentStore(config,transport);
  for(const action of [()=>store.put('id',new Uint8Array()),()=>store.get('id')])await assert.rejects(action,e=>e.status===503&&!e.message.includes(config.SUPABASE_STORAGE_KEY));
 }
});
test('bad endpoints, public keys, unknown backends and unsafe object paths never send credentials',async()=>{
 let calls=0;const transport=async()=>{calls++;return new Response()};
 for(const patch of [{SUPABASE_URL:'http://example-project.supabase.co'},{SUPABASE_URL:'https://evil.test'},{SUPABASE_URL:'https://example-project.supabase.co?leak=1'},{SUPABASE_URL:'https://user:pass@example-project.supabase.co'},{SUPABASE_STORAGE_KEY:''},{SUPABASE_STORAGE_KEY:'sb_publishable_wrong-key'},{SUPABASE_STORAGE_BUCKET:'../public'},{APP_FILE_STORAGE:'unknown'}])assert.throws(()=>attachmentStore({...config,...patch},transport),e=>e.status===503);
 const store=attachmentStore(config,transport);await assert.rejects(()=>store.get('../other'),e=>e.status===503);assert.equal(calls,0);
});
