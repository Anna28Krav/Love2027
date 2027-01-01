import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceBurn} from '../web/new-year/sparklers.js';
test('a sparkler moves down its coating, cools and ends',()=>{
 let s={phase:'burning',progress:0,cooling:0};
 s=advanceBurn(s,8);assert.equal(s.progress,.5);assert.equal(s.phase,'burning');
 s=advanceBurn(s,8);assert.equal(s.progress,1);assert.equal(s.phase,'cooling');
 s=advanceBurn(s,2);assert.equal(s.phase,'done');assert.equal(s.progress,1);
});
test('eternal mode keeps the live point and normal mode resumes from it',()=>{
 const s={phase:'burning',progress:.4,cooling:0};assert.deepEqual(advanceBurn(s,40,true),s);
 assert.ok(advanceBurn(s,1,false).progress>.4);assert.equal(s.progress,.4);
});
