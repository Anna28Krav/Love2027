import test from 'node:test';
import assert from 'node:assert/strict';
import {journalThemes,pageTheme,journalLayers,journalSnapshot,resizedLayerWidth,addPhotoLayers} from '../web/new-year/journal-model.js';
test('nine page themes are distinct and unknown saved theme falls back safely',()=>{
 assert.equal(journalThemes.length,9);assert.equal(new Set(journalThemes.map(t=>t.id)).size,9);
 assert.equal(pageTheme('missing').id,'classic');
});
test('old notes keep their stickers and positions without changing the source',()=>{
 const d={stickers:[14,2],customStickers:['file-a'],stickerPositions:{0:{x:41,y:63}}},before=JSON.stringify(d);
 const layers=journalLayers(d);assert.equal(layers.length,3);assert.equal(layers[0].toy,14);assert.equal(layers[0].x,41);assert.equal(layers[0].y,63);assert.equal(layers[2].fileId,'file-a');assert.equal(JSON.stringify(d),before);
 assert.deepEqual(journalLayers({...d,layers:[]}),[]);
});
test('saving a decorated page preserves attachments and legacy answers and bounds movable objects',()=>{
 const note={data:{title:'Старое имя',files:['photo','drawing'],fields:{question:'answer'},customStickers:['drawing'],extra:'keep'}};
 const data=journalSnapshot(note,{title:'Новое имя',text:'Первая строка\nВторая строка',pageTheme:'hearts',layers:[{id:'draw',fileId:'drawing',x:999,y:-99,w:999,angle:999}]});
 assert.equal(data.title,'Новое имя');assert.deepEqual(data.files,['photo','drawing']);assert.equal(data.fields.question,'answer');assert.equal(data.extra,'keep');assert.equal(data.layers[0].x,96);assert.equal(data.layers[0].y,3);assert.equal(data.layers[0].w,150);assert.equal(data.layers[0].angle,180);assert.equal(note.data.title,'Старое имя');
});

test('corner scaling follows the rotated diagonal and keeps large sizes on save',()=>{
 assert.equal(resizedLayerWidth(20,50,50,500),40);
 assert.equal(resizedLayerWidth(40,-50,-50,500),20);
 assert.equal(resizedLayerWidth(20,-50,50,500,90),40);
 assert.equal(resizedLayerWidth(20,-900,-900,500),3);
 assert.equal(journalSnapshot({data:{}},{title:'Фото',layers:[{w:110}]}).layers[0].w,110);
});
test('old and newly uploaded photos become editable layers without duplicating stickers or removed photos',()=>{
 const entries=[{id:'photo',data:{type:'image/jpeg'}},{id:'audio',data:{type:'audio/webm'}},{id:'drawing',data:{type:'image/png'}}];
 const data={files:['photo','audio','drawing'],decorationFiles:['drawing'],layers:[]};
 const layers=addPhotoLayers(data,entries);assert.equal(layers.length,1);assert.equal(layers[0].kind,'photo');
 assert.equal(addPhotoLayers({...data,layers},entries).length,1);
 assert.equal(addPhotoLayers({...data,decorationFiles:['drawing','photo']},entries).length,0);
 assert.deepEqual(data.layers,[]);
});
