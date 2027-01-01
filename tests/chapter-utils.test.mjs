import test from 'node:test';
import assert from 'node:assert/strict';
import {kyivDateTimeISO,countdownParts,paperTitle} from '../web/new-year/chapter-utils.js';
test('countdowns use Kyiv seasonal time instead of the viewer timezone',()=>{
 assert.equal(kyivDateTimeISO('2027-01-01T00:00'),'2027-01-01T00:00+02:00');
 assert.equal(kyivDateTimeISO('2027-07-01T18:30'),'2027-07-01T18:30+03:00');
 assert.throws(()=>kyivDateTimeISO('not a date'));
});
test('countdown ends at zero without negative values',()=>{
 const t=Date.parse('2027-01-01T00:00:00+02:00');
 assert.deepEqual(countdownParts('2027-01-02T01:02:03+02:00',t),{reached:false,values:[1,1,2,3]});
 assert.deepEqual(countdownParts('2026-12-31T23:59:59+02:00',t),{reached:true,values:[0,0,0,0]});
});
test('a memory can be a photo without a written caption',()=>{
 assert.equal(paperTitle('memory','','',true),'Наше воспоминание');
 assert.equal(paperTitle('memory','','',false),'');
 assert.equal(paperTitle('wish','','Погулять у реки',false),'Погулять у реки');
});
