import test from 'node:test';
import assert from 'node:assert/strict';
import {brushSettings,createUndoHistory} from '../web/new-year/drawing-tools.js';
test('drawing tools keep user opacity and have distinct strokes',()=>{
 const pen=brushSettings('pen',4,.5),marker=brushSettings('marker',4,.5),pencil=brushSettings('pencil',4,.5),eraser=brushSettings('eraser',4,.5);
 assert.equal(pen.alpha,.5);assert.ok(marker.width>pen.width);assert.ok(marker.alpha<pen.alpha);assert.ok(pencil.width<pen.width);assert.equal(eraser.alpha,1);assert.equal(brushSettings('unknown').tool,'pen');
});
test('undo and redo restore previous strokes and a new stroke discards redo only',()=>{
 const h=createUndoHistory('blank',4);assert.equal(h.canUndo,false);h.push('one');h.push('two');assert.equal(h.undo(),'one');assert.equal(h.canRedo,true);assert.equal(h.redo(),'two');h.undo();h.push('new');assert.equal(h.canRedo,false);assert.equal(h.undo(),'one');assert.equal(h.undo(),'blank');assert.equal(h.undo(),'blank');
});
