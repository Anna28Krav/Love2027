import test from 'node:test';
import assert from 'node:assert/strict';
import {ornamentRows,ornamentSheets} from '../web/new-year/ornaments.js';
test('the shared chest has exactly 82 distinct ready-made ornaments',()=>{
 const catalog=[...ornamentRows().flat(),...[0,1,2,3].map(toy=>({toy,sheet:4}))];
 assert.equal(catalog.length,82);
 assert.equal(new Set(catalog.map(({sheet,toy})=>sheet+':'+toy)).size,82);
 for(const {sheet,toy} of catalog)assert.ok(ornamentSheets[sheet].names[toy]);
 assert.equal(catalog.filter(e=>e.sheet===19).length,21);
});
