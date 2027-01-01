import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const source=await readFile(new URL('../web/chapter-inline.js',import.meta.url),'utf8');
test('old unlock state cannot reveal a chapter before this visit’s box and key',async()=>{
 const listeners={},host={hidden:false},next={hidden:true,disabled:false},note={hidden:true,textContent:''};let accepted=false,opened=false,fetches=0;
 const nodes={'#chapter-two':host,'#next':next,'#nextNote':note,'#box':{classList:{contains:()=>opened}},'#yes':{getAttribute:()=>accepted?'true':'false'}};
 runInNewContext(source,{document:{querySelector:s=>nodes[s],addEventListener:(event,fn)=>listeners[event]=fn},localStorage:{getItem:()=> 'yes'},fetch:async()=>{fetches++;return {ok:false}},console});
 assert.equal(host.hidden,true);assert.equal(fetches,0);
 await listeners['open-new-year']();assert.equal(fetches,0);
 accepted=true;await listeners['open-new-year']();assert.equal(fetches,0);
 opened=true;await listeners['open-new-year']();assert.equal(fetches,0);
 next.hidden=false;await listeners['open-new-year']();assert.equal(fetches,1);
 host.hidden=false;listeners['close-new-year']();assert.equal(host.hidden,true);
});
