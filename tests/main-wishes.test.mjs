import test from 'node:test';
import assert from 'node:assert/strict';
import {mainWishes,mainWishRows} from '../web/new-year/main-wishes.js';
import {ornamentRows,ornamentTitle} from '../web/new-year/ornaments.js';
test('all twelve wish symbols are available in the tree chest',()=>{
 const available=new Set(ornamentRows().flat().map(({sheet,toy})=>`${sheet}:${toy}`));
 assert.equal(mainWishes.length,12);
 for(const w of mainWishes)assert.ok(available.has(`${w.sheet}:${w.toy}`),w.title);
 assert.deepEqual(mainWishes.slice(0,6).map(w=>ornamentTitle(w.toy,w.sheet)),['Зимний домик','Колесо обозрения','Волчонок','Жемчужная медуза','Два зайчика','Два сердца']);
});
test('saved wishes retain identity and custom wishes survive the redesigned list',()=>{
 const saved=[{id:'old',data:{title:'Жить рядом и просыпаться вместе',status:'done'}},{id:'custom',data:{title:'Наш особенный план'}},{id:'renamed',data:{title:'Поездка к морю',wishKey:'our-trip'}}];
 const before=JSON.stringify(saved),rows=mainWishRows(saved);
 assert.equal(rows.length,13);
 assert.equal(rows[0].entry.id,'old');assert.equal(rows[1].entry.id,'renamed');
 assert.equal(rows.at(-1).title,'Наш особенный план');assert.equal(rows.at(-1).entry.id,'custom');
 assert.equal(JSON.stringify(saved),before);
});

test('updated wording keeps prior saved plans attached to their original record',()=>{
 const entries=[{id:'river',data:{title:'Чаще выбираться к речке'}},{id:'future',data:{title:'Построить планы на будущее и начать воплощать их в нашу жизнь'}},{id:'album',data:{title:'Собрать альбом наших счастливых моментов'}}];
 const rows=mainWishRows(entries);
 assert.equal(rows.length,12);assert.equal(rows[3].entry.id,'river');assert.equal(rows[7].entry.id,'future');assert.equal(rows[11].entry.id,'album');
 assert.equal(mainWishes[0].caption,'Наш тёплый уютный дом и дни рядом друг с другом.');
 assert.equal(mainWishes[6].caption,'Быть рядом и помогать смелее исполнять мечты друг друга.');
 assert.equal(mainWishes[7].caption,'Делать маленькие шаги вместе и приближать счастливую совместную жизнь.');
});
