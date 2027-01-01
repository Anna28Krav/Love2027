// Reveal a scene only after its actual images and fonts have finished decoding.
const decoded = new Map();
export function cssImageUrls(text, base) {
 return [...text.matchAll(/url\(\s*['"]?([^'"\s)]+)['"]?\s*\)/g)]
  .map(m=>new URL(m[1],base).href)
  .filter(url=>/\.(?:png|webp|jpe?g|svg|gif|avif)(?:[?#]|$)/i.test(url));
}
export function collectImages(root) {
 const urls=new Set();
 for(const el of root.querySelectorAll('img[src],image[href]')) {
  const value=el.currentSrc||el.getAttribute('src')||el.getAttribute('href');
  if(value&&!value.startsWith('#'))urls.add(new URL(value,el.baseURI).href);
 }
 const sheets=[...root.querySelectorAll('link[rel="stylesheet"],style')].map(el=>el.sheet).filter(Boolean);
 if(root===document)sheets.push(...document.styleSheets);
 for(const sheet of new Set(sheets)) {
  try {for(const rule of sheet.cssRules)for(const url of cssImageUrls(rule.cssText,sheet.href||document.baseURI))urls.add(url)}catch{}
 }
 for(const el of root.querySelectorAll('[style]'))for(const url of cssImageUrls(el.getAttribute('style'),el.baseURI))urls.add(url);
 return [...urls];
}
function decodeImage(url) {
 if(decoded.has(url))return decoded.get(url);
 const task=new Promise((resolve,reject)=>{
  const img=new Image();let timer;
  const finish=(error)=>{clearTimeout(timer);img.onload=img.onerror=null;error?reject(error):resolve()};
  timer=setTimeout(()=>finish(new Error('Загрузка картинки заняла слишком много времени.')),45000);
  img.onerror=()=>finish(new Error('Не удалось загрузить картинку.'));
  img.onload=async()=>{try{await img.decode();finish()}catch{finish(new Error('Картинка ещё не готова.'))}};
  img.src=url;
 });
 decoded.set(url,task);task.catch(()=>decoded.delete(url));return task;
}
export async function prepareAssets(root=document,{onProgress=()=>{}}={}) {
 for(const img of root.querySelectorAll('img[src]'))img.loading='eager';
 const urls=collectImages(root);let next=0,done=0;
 onProgress(0,urls.length+1);
 await Promise.all(Array.from({length:Math.min(6,urls.length)},async()=>{
  while(next<urls.length){const url=urls[next++];await decodeImage(url);onProgress(++done,urls.length+1)}
 }));
 if(document.fonts)await document.fonts.ready;
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 onProgress(done+1,urls.length+1);
}
export async function waitForAssets(root=document,label='Готовим нашу историю') {
 const notice=document.createElement('div');notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');
 notice.style.cssText='position:fixed;z-index:10000;left:50%;bottom:24px;transform:translateX(-50%);max-width:calc(100vw - 32px);width:max-content;padding:14px 22px;border:1px solid #c7b58d;border-radius:20px;background:#faf8f2f5;color:#70263b;box-shadow:0 4px 30px #243b5520;text-align:center;font:15px/1.5 system-ui,sans-serif';
 const text=document.createElement('span');notice.append(text);document.body.append(notice);
 try {
  for(;;){
   try{await prepareAssets(root,{onProgress:(done,total)=>{text.textContent=label+'… '+(total?Math.floor(done/total*100):100)+'%'}});return}
   catch{
    text.textContent='Не всё успело загрузиться. Проверь соединение.';
    const retry=document.createElement('button');retry.textContent='Попробовать ещё раз';retry.style.cssText='display:block;margin:10px auto 0;padding:8px 14px;border:1px solid #70263b;border-radius:18px;background:#fff;color:#70263b;cursor:pointer';notice.append(retry);
    await new Promise(resolve=>retry.addEventListener('click',resolve,{once:true}));retry.remove();
   }
  }
 }finally{notice.remove()}
}
