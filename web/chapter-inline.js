const host=document.querySelector('#chapter-two');
let loading=null,loaded=false;
function keyReady(){const box=document.querySelector('#box'),next=document.querySelector('#next');return document.querySelector('#yes')?.getAttribute('aria-pressed')==='true'&&box?.classList.contains('open')&&next&&!next.hidden;}
host.hidden=true;
async function loadChapter(event){
 const scroll=event?.detail?.scroll===true;
 const show=()=>{host.hidden=false;if(scroll)host.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})};
 if(!keyReady())return;
 if(loaded){show();return;}
 if(loading){await loading;if(loaded&&keyReady())show();return;}
 const next=document.querySelector('#next'),note=document.querySelector('#nextNote');
 if(next)next.disabled=true;
 if(note){note.hidden=true;note.textContent=''}
 loading=(async()=>{
  const response=await fetch('/api/chapter');if(!response.ok)throw new Error('Не удалось раскрыть продолжение. Нажми ещё раз.');
  const parsed=new DOMParser().parseFromString(await response.text(),'text/html'),shadow=host.shadowRoot||host.attachShadow({mode:'open'});
  parsed.body.querySelectorAll('script,footer,.topbar,#chapterMenu').forEach(el=>el.remove());
  const wrapper=document.createElement('div');wrapper.className='chapter-two';wrapper.innerHTML=parsed.body.innerHTML;
  wrapper.querySelectorAll('[src],[href]').forEach(el=>{for(const attr of ['src','href']){const value=el.getAttribute(attr);if(value&&!value.startsWith('#')&&!value.startsWith('data:'))el.setAttribute(attr,new URL(value,location.origin+'/new-year/').href)}});
  // Keep initialization controls out of the visible page without adding a toolbar.
  const controls=document.createElement('div');controls.hidden=true;controls.innerHTML='<button id="menuButton"></button><button id="accountButton"></button><nav id="chapterMenu" hidden></nav>';wrapper.append(controls);
  // Critical positioning prevents the snow canvas taking up a screen before CSS loads.
  const snow=wrapper.querySelector('#snow');snow.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;';
  const css=document.createElement('link');css.rel='stylesheet';css.href='/new-year/year.css?v=27';
  const ready=new Promise((resolve,reject)=>{css.onload=resolve;css.onerror=()=>reject(new Error('Не удалось загрузить оформление. Нажми ещё раз.'))});
  const scoped=document.createElement('style');scoped.textContent=':host{display:block;width:100%;isolation:isolate;overflow-anchor:none}.chapter-two{overflow:clip;clip-path:inset(0);padding:0}.chapter-two:not(.chapter-active):before,.chapter-two:not(.chapter-active) #snow{opacity:0}.chapter-two>.opening{padding-top:110px}.chapter-two>canvas{position:fixed}html{scroll-behavior:auto}';
  shadow.replaceChildren(css,scoped,wrapper);
  const module=await import('/new-year/year.js?v=27');
  await ready;
  if(!keyReady())return;
  host.hidden=false;wrapper.style.visibility='hidden';
  const {waitForAssets}=await import('/asset-readiness.js?v=1');
  await waitForAssets(shadow,'Готовим новую главу');
  await module.initChapter(shadow);
  await waitForAssets(shadow,'Дорисовываем наши страницы');
  wrapper.style.visibility='';loaded=true;
  if(!keyReady()){host.hidden=true;return}
  if(scroll)show();
  // The box reveals continuation in place; only an explicit Next click scrolls.
 })();
 try{await loading}catch(e){host.hidden=true;if(note){note.textContent=e.message;note.hidden=false}}finally{loading=null;if(next)next.disabled=false}
}
document.addEventListener('open-new-year',loadChapter);
document.addEventListener('close-new-year',()=>{host.hidden=true});
