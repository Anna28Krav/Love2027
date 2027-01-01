import test from 'node:test';
import assert from 'node:assert/strict';
import {monthProfiles,monthProfile,monthPlanRows,cabinetCell} from '../web/new-year/month-model.js';
import {cabinetDoors} from '../web/new-year/year-cabinet.js';
test('all twelve months have distinct themes and paired doors inside the cabinet',()=>{
 assert.equal(monthProfiles.length,12);assert.equal(new Set(monthProfiles.map(p=>p.line)).size,12);
 const cells=monthProfiles.map((p,i)=>{assert.equal(p.ideas.length,2);const r=cabinetCell(i);assert(r.x>=0&&r.x+r.w<=1122&&r.y+r.h<=1402);return r.x+':'+r.y});assert.equal(new Set(cells).size,12);
 const html=cabinetDoors();assert.equal((html.match(/class="cabinet-leaf leaf-left"/g)||[]).length,12);assert.equal((html.match(/class="cabinet-leaf leaf-right"/g)||[]).length,12);
 assert.throws(()=>monthProfile(12));assert.throws(()=>monthProfile(-1));
});
test('saved monthly plans keep their identity and do not duplicate starter ideas',()=>{
 const key='month-7-0',saved={id:'camp',data:{month:7,monthIdea:key,title:'Наш изменённый план',status:'done'}},other={id:'extra',data:{month:7,title:'Вечер вдвоём'}},wrong={id:'other',data:{month:0,title:'Другое'}};
 const rows=monthPlanRows(7,[saved,other,wrong]);assert.equal(rows.length,3);assert.equal(rows[0].entry,saved);assert.equal(rows[0].title,'Наш изменённый план');assert.equal(rows.at(-1).entry,other);
 assert.equal(monthPlanRows(7,[],[key]).length,1);
 assert.equal(monthPlanRows(7,[{...saved,data:{...saved.data,archived:true}}],[key]).length,1);
});
test('all compartments can remain open and their content has a separate action',()=>{
 const html=cabinetDoors([],new Set(Array.from({length:12},(_,i)=>i)));
 assert.equal((html.match(/aria-expanded="true"/g)||[]).length,12);assert.equal((html.match(/data-open-month=/g)||[]).length,12);assert.equal((html.match(/data-cabinet-toggle=/g)||[]).length,12);assert(!html.includes(' inert'));
 const closed=cabinetDoors();assert.equal((closed.match(/ inert/g)||[]).length,12);
});
test('refined starter wording keeps earlier saved plans attached without rewriting personal changes',()=>{
 const old={id:'october-dinner',data:{month:9,title:'Приготовить вместе новый ужин',status:'done'}};
 const rows=monthPlanRows(9,[old]);assert.equal(rows.length,2);assert.equal(rows[0].entry,old);assert.equal(rows[0].title,'Приготовить вместе необычный ужин');assert.equal(old.data.title,'Приготовить вместе новый ужин');
 const personal={...old,data:{...old.data,monthIdea:'month-9-0',title:'Наш любимый ужин'}};
 assert.equal(monthPlanRows(9,[personal])[0].title,'Наш любимый ужин');
});
test('opened compartment leaves are real enabled close buttons, closed leaves cannot steal clicks',()=>{
 const closed=cabinetDoors(),opened=cabinetDoors([],new Set([0]));
 assert.equal((closed.match(/data-cabinet-leaf=/g)||[]).length,24);
 assert.equal((closed.match(/disabled aria-hidden="true" tabindex="-1"/g)||[]).length,24);
 assert.equal((opened.match(/disabled aria-hidden="true" tabindex="-1"/g)||[]).length,22);
 assert.equal((opened.match(/<button type="button" class="cabinet-leaf/g)||[]).length,24);
});
