import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const source=await readFile(new URL('../web/reply-sync.js',import.meta.url),'utf8');
function setup({url='https://site.test/',role='anya',initialStorage=[],entries=Promise.resolve(Response.json({entries:[]}))}={}){
 const nodes=new Map(),requests=[],events=[],changes=[];let scrolls=0,focused=null;
 function element(id){if(!nodes.has(id))nodes.set(id,{hidden:true,value:'',textContent:'',disabled:false,attributes:{},listeners:{},addEventListener(type,fn){this.listeners[type]=fn},setAttribute(k,v){this.attributes[k]=v},focus(options){focused={id,options}},scrollIntoView(){scrolls++}});return nodes.get(id)}
 const storage=new Map(initialStorage),location={href:url};
 runInNewContext(source,{URL,Response,location,history:{replaceState(_state,_title,next){changes.push(next);location.href=new URL(next,location.href).href}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},CustomEvent:class{constructor(type){this.type=type}},document:{querySelector:element,dispatchEvent:e=>events.push(e.type)},fetch:async(path,options)=>{requests.push({path,options});if(path==='/api/me')return Response.json({id:'profile-'+role,role});if(path==='/api/join')return Response.json({ok:true});if(path==='/api/entries')return entries;if(path==='/api/reply')return Response.json({mailState:'pending'});throw new Error('unexpected request')}});
 return{element,requests,events,changes,storage,get focused(){return focused},get scrolls(){return scrolls}};
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
test('yes saves the decision without a text box, while no offers a written reply',async()=>{
 const ui=setup();await settle();
 ui.element('#yes').listeners.click();await settle();
 assert.equal(ui.element('#replyArea').hidden,true);assert.equal(ui.element('#replyStatus').hidden,true);assert.equal(ui.element('#joined').hidden,false);assert.equal(ui.focused,null);
 const yes=ui.requests.find(r=>r.path==='/api/reply');assert.deepEqual(JSON.parse(yes.options.body),{answer:'yes',text:''});
 ui.element('#later').listeners.click();assert.equal(ui.element('#replyArea').hidden,false);assert.equal(ui.focused.id,'#reply');assert.equal(ui.focused.options.preventScroll,true);
 ui.element('#reply').value='Мой ответ';ui.element('#reply').listeners.input();assert.equal(ui.element('#joined').hidden,true);assert.equal(ui.scrolls,0);
 await ui.element('#saveReply').onclick();const request=ui.requests.filter(r=>r.path==='/api/reply').at(-1);assert.deepEqual(JSON.parse(request.options.body),{answer:'no',text:'Мой ответ'});
});
test('a late saved reply never replaces text already being typed',async()=>{
 let finish;const entries=new Promise(resolve=>finish=resolve),ui=setup({entries});
 ui.element('#later').listeners.click();ui.element('#reply').value='Новое сообщение';ui.element('#reply').listeners.input();
 finish(Response.json({entries:[{kind:'reply',author:'roma',data:{answer:'no',text:'Старый ответ'}}]}));await settle();
 assert.equal(ui.element('#reply').value,'Новое сообщение');assert.equal(ui.element('#joined').hidden,true);
});
test('an invitation binds the signed-in partner before saving and keeps the first page',async()=>{
 const ui=setup({url:'https://site.test/?invite=one-use-token',role:null});await settle();await settle();
 assert.equal(ui.requests.filter(r=>r.path==='/api/join').length,1);assert.deepEqual(ui.changes,['/']);assert.equal(ui.events.length,0);
 ui.element('#yes').listeners.click();await settle();
 assert.ok(ui.requests.findIndex(r=>r.path==='/api/join')<ui.requests.findIndex(r=>r.path==='/api/reply'));
});
test('restoring a saved yes never reveals the box until an explicit yes click',async()=>{
 const ui=setup({role:'roma',entries:Promise.resolve(Response.json({entries:[{kind:'reply',author:'roma',data:{answer:'yes',text:''}}]}))});await settle();
 assert.equal(ui.element('#joined').hidden,true);assert.equal(ui.element('#replyArea').hidden,true);assert.equal(ui.element('#replyStatus').hidden,true);
 assert.equal(ui.requests.filter(r=>r.path==='/api/reply').length,0);
 ui.element('#yes').listeners.click();await settle();assert.equal(ui.element('#joined').hidden,false);
});

for(const role of ['anya','roma'])test(role+' restores only its own answer',async()=>{
 const other=role==='anya'?'roma':'anya';
 const ui=setup({role,entries:Promise.resolve(Response.json({entries:[
  {kind:'reply',author:other,data:{answer:'yes',text:'Ответ партнёра'}},
  {kind:'reply',author:role,data:{answer:'no',text:'Мой личный ответ'}}
 ]}))});await settle();
 assert.equal(ui.element('#later').attributes['aria-pressed'],'true');
 assert.equal(ui.element('#yes').attributes['aria-pressed'],'false');
 assert.equal(ui.element('#reply').value,'Мой личный ответ');
 assert.equal(ui.element('#joined').hidden,true);
});
test('a shared browser never restores the other account or the old unscoped draft',async()=>{
 const ui=setup({role:'roma',initialStorage:[['ar-reply','Старый неизвестный черновик'],['ar-reply-v2:profile-anya','Личный черновик Ани'],['ar-reply-v2:profile-roma','Черновик Ромы']]});await settle();
 assert.equal(ui.element('#reply').value,'Черновик Ромы');
 ui.element('#reply').value='Новый черновик Ромы';ui.element('#reply').listeners.input();
 assert.equal(ui.storage.get('ar-reply-v2:profile-roma'),'Новый черновик Ромы');
 assert.equal(ui.storage.get('ar-reply-v2:profile-anya'),'Личный черновик Ани');
});
