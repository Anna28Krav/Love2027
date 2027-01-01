import test from 'node:test';
import assert from 'node:assert/strict';
import {cssImageUrls,prepareAssets} from '../web/asset-readiness.js';

test('relative image URLs resolve against their stylesheet rather than the embedded document',()=>{
 assert.deepEqual(cssImageUrls('background:url("../assets/snow.webp?v=2");src:url(../fonts/a.woff)','https://example.test/new-year/year.css'),['https://example.test/assets/snow.webp?v=2']);
});

test('readiness waits for decoded pixels and fonts, and a failed image can be retried',async()=>{
 const original={Image:globalThis.Image,document:globalThis.document,requestAnimationFrame:globalThis.requestAnimationFrame};
 let releaseImage,releaseFont,fail=true;
 const pixels=new Promise(resolve=>releaseImage=resolve),fonts=new Promise(resolve=>releaseFont=resolve);
 globalThis.document={baseURI:'https://example.test/',styleSheets:[],fonts:{ready:fonts}};
 globalThis.requestAnimationFrame=fn=>{queueMicrotask(fn);return 1};
 globalThis.Image=class{set src(value){queueMicrotask(()=>fail?this.onerror():this.onload())}decode(){return pixels}};
 const img={loading:'lazy',currentSrc:'',baseURI:'https://example.test/',getAttribute:()=>'/snow.png'};
 const root={querySelectorAll(selector){return selector==='img[src],image[href]'||selector==='img[src]'?[img]:[]}};
 try{
  await assert.rejects(prepareAssets(root),/картинку/);
  fail=false;let finished=false;
  const waiting=prepareAssets(root).then(()=>finished=true);
  await new Promise(resolve=>setImmediate(resolve));assert.equal(finished,false);assert.equal(img.loading,'eager');
  releaseImage();await new Promise(resolve=>setImmediate(resolve));assert.equal(finished,false);
  releaseFont();await waiting;assert.equal(finished,true);
 }finally{Object.assign(globalThis,original)}
});
