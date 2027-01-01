import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseWishSymbol,savedWishSymbol} from '../web/new-year/wish-symbols.js';
import {ornamentRows} from '../web/new-year/ornaments.js';
test('symbols vary within the matching theme and always exist in the tree chest',()=>{
 const ready=new Set(ornamentRows().flat().map(e=>`${e.sheet}:${e.toy}`));
 for(const title of ['Наш дом','Путешествие вдвоём','Ночёвка в палатке','Отдых на речке','Общая традиция','Наши свидания','Личная мечта','Решить проблемы отношений','Фотоальбом','Планы на будущее','Новая заметка']){
  for(const n of [0,.3,.7,.999]){const s=chooseWishSymbol({title},()=>n);assert.ok(ready.has(`${s.sheet}:${s.toy}`),title)}
 }
 assert.notDeepEqual(chooseWishSymbol({title:'Путешествие'},()=>0),chooseWishSymbol({title:'Путешествие'},()=>.999));
 const symbol=chooseWishSymbol({title:'Наш дом'},()=>0);
 assert.deepEqual(chooseWishSymbol({title:'Наш дом',symbol},()=>.999),symbol);
 const e={id:'stable',data:{title:'Наш дом'}};assert.deepEqual(savedWishSymbol(e),savedWishSymbol(e));
});
