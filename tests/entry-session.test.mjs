import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const source=await readFile(new URL('../web/entry-session.js',import.meta.url),'utf8');
function setup(role,response=Response.json({ok:true})){
 const calls=[],redirects=[],history=[],listeners={};
 const location={origin:'https://site.test',href:'https://site.test/api/story',pathname:'/api/story',replace:path=>redirects.push(path)};
 const window={fetch:async(input,options)=>{calls.push({input,options});return response}};
 runInNewContext(source,{window,location,history:{replaceState:(_a,_b,path)=>history.push(path)},document:{querySelector:()=>role?{content:role}:null},Headers,URL,addEventListener:(event,fn)=>listeners[event]=fn});
 return{window,calls,redirects,history,listeners};
}
test('a story cannot initialize without the server-issued profile',()=>{
 const ui=setup(null);assert.deepEqual(ui.redirects,['/']);assert.equal(ui.calls.length,0);
});
test('API calls bind to the issued profile so another tab cannot silently change authorship',async()=>{
 const ui=setup('roma');await ui.window.fetch('/api/entries',{method:'POST',body:'{}'});
 assert.equal(ui.calls[0].options.headers.get('X-Expected-Role'),'roma');assert.equal(ui.calls[0].options.credentials,'same-origin');assert.deepEqual(ui.history,['/']);
});
test('expired access redirects to the date form without returning an error to diary UI',async()=>{
 const ui=setup('anya',Response.json({error:'Вход не выполнен'},{status:401}));let returned=false;
 ui.window.fetch('/api/entries').then(()=>returned=true);
 await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(ui.redirects,['/']);assert.equal(returned,false);
});
