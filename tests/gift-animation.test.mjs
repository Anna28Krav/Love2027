import test from 'node:test';
import assert from 'node:assert/strict';
import {nextGiftPosition} from '../web/new-year/gift-animation.js';
test('gift animation reverses from its current position and stops at either end',()=>{
 const forward=nextGiftPosition(0,7,400);assert.equal(forward,2.5);
 const reversed=nextGiftPosition(forward,0,160);assert.equal(reversed,1.5);
 assert.equal(nextGiftPosition(reversed,0,10000),0);
 assert.equal(nextGiftPosition(6.5,7,10000),7);
 assert.equal(nextGiftPosition(4,7,-1),4);
 assert.equal(nextGiftPosition(7,7,160),7);
});
