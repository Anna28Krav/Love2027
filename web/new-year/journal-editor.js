import {brushSettings,createUndoHistory} from './drawing-tools.js';
import {extraJournalStickers,journalSticker,journalStickerArt} from './journal-stickers.js';
import {ornamentStyle,ornamentTitle,ornamentRows} from './ornaments.js?v=3';
import {chooseWishSymbol} from './wish-symbols.js';
import {journalThemes,pageTheme,journalLayers,journalSnapshot,cleanLayer,clamp,resizedLayerWidth,addPhotoLayers} from './journal-model.js';

export function createJournalEditor({root,getMe,getEntries,put,uploadFiles,openPaper,mediaHtml,reactionHtml,bindReactions,partnerLink,toast}){
 const $=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)];
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const owners={anya:{name:'Аня',heading:'Дневник Ани',view:'18 15 710 1000'},roma:{name:'Рома',heading:'Дневник Ромы',view:'790 15 728 1000'}};
 const templates={keep:{title:'Хочу сохранить',explain:'Тёплые моменты, привычки и всё то, что хочется беречь.'},change:{title:'Хочу изменить',explain:'Что хочется попробовать немного иначе и с какого шага начать.'},answers:{title:'Что для меня важно',explain:'Вопросы о чувствах, желаниях и наших маленьких шагах.'}};
 const promptKeys=['Что мне сейчас важно?','Чего мне не хватает?','Что я хочу чувствовать рядом с тобой?','Чего хочу для себя в новом году?','Чего хочу для нас?','Что готова или готов менять в своих поступках?','Какой первый шаг могу предложить?','Какая поддержка поможет мне чувствовать себя любимой или любимым?'];
 const prompts=['Что мне сейчас важно?','Чего мне не хватает?','Что я хочу чаще чувствовать рядом с тобой?','Чего я действительно хочу для себя в этом новом году?','Чего хочу для нас?','Что готова или готов постепенно менять в своих поступках?','Какой первый шаг могу предложить сегодня?','Какая поддержка помогает мне чувствовать себя любимым человеком?'];
 let current=null,timer,queue=Promise.resolve(),navigation=0,selectedLayer=null,previewUrl=null;
 const notes=role=>getEntries().filter(e=>e.kind==='note'&&!e.data.archived&&e.author===role).sort((a,b)=>b.updated_at.localeCompare(a.updated_at));
 function recoveryKey(n){return 'ar-note-recovery:'+getMe()?.id+':'+(n.id||n.data.template||'new')}
 function snapshot(draft=null){
  if(!current?.own||!$('#noteForm'))return null;
  const form=new FormData($('#noteForm')),data=journalSnapshot(current.note,{title:form.get('title'),text:String(form.get('text')||''),layers:current.note.data.layers,pageTheme:current.note.data.pageTheme,draft:draft===null?current.note.data.draft:Boolean(draft)});
  if(data.template==='answers')data.fields={...current.note.data.fields,...Object.fromEntries(promptKeys.map((p,i)=>[p,String(form.get('prompt'+i)||'')]))};
  return {data,visibility:String(form.get('visibility')||'private')};
 }
 function cache(s=snapshot()){
  if(!s||!current?.own)return null;
  const key=recoveryKey(current.note),value=JSON.stringify({id:current.note.id,...s,updatedAt:new Date().toISOString()});
  try{localStorage.setItem(key,value)}catch{}return {key,value};
 }
 function status(message){if($('#noteStatus'))$('#noteStatus').textContent=message}
 function dirty(){if(!current?.own)return;current.revision++;cache();clearTimeout(timer);status('Сохраняю черновик…');timer=setTimeout(()=>saveDraft(),850)}
 async function saveDraft(draft=null){
  clearTimeout(timer);const s=snapshot(draft);if(!s)return queue;
  const ctx=current,note=ctx.note,cached=cache(s),{data,visibility}=s;
  const content=data.text||Object.values(data.fields||{}).some(Boolean)||(data.files||[]).length||data.layers.length||data.title!=='Новая заметка'||data.pageTheme!=='classic';
  if(!content&&draft!==false)return queue;
  data.symbol=chooseWishSymbol(data);const liveLayers=note.data.layers;note.data={...note.data,...data,layers:liveLayers};note.visibility=visibility;
  queue=queue.catch(()=>{}).then(async()=>{
   const old=note.id?getEntries().find(e=>e.id===note.id)||note:null;
   const saved=await put('note',data,visibility,old),localData=note.data;Object.assign(note,saved);note.data=localData;
   try{if(cached&&localStorage.getItem(cached.key)===cached.value)localStorage.removeItem(cached.key)}catch{}
   if(current===ctx){status(saved.data.draft?'Черновик сохранён':'Запись сохранена');renderSidebar();renderSymbol()}
   if(draft===false)toast(visibility==='private'?'Сохранено только для тебя':'Запись видна вам обоим');
  }).catch(e=>{if(current===ctx)status('Не удалось сохранить: '+e.message);toast(e.message)});
  return queue;
 }
 function beforeClose(){cache();saveDraft();clearTimeout(timer);current=null}
 addEventListener('pagehide',()=>cache());
 async function navigate(role,id=null,template=null){const seq=++navigation;await saveDraft();if(seq===navigation)open(role,id,template)}
 function ownerHtml(role){const o=owners[role];return '<div class="journal-owner"><span class="journal-owner-label">Личный дневник</span><div class="journal-owner-name"><h2>'+o.name+'</h2><img src="/assets/hearts-cherry-metal.png" alt="Красные карабины-сердечки"></div></div>'}
 function renderSidebar(){
  const aside=$('#journalIndex');if(!aside||!current)return;const {role,own,note}=current,list=notes(role),colors=['#9bbccc','#aa667a','#bba263','#93ab97','#a393bd'];
  const tab=(e,i,draft)=>'<button type="button" class="journal-ribbon '+(draft?'journal-draft-tab':'journal-saved-tab')+' '+(e.id===note.id?'active':'')+'" style="--tab-color:'+colors[i%colors.length]+'" data-journal-note="'+esc(e.id)+'"><span>'+esc(e.data.title||'Без названия')+'</span></button>';
  const templatesHtml=Object.entries(templates).map(([key,t],i)=>{const entry=list.find(e=>e.data.template===key);return '<button type="button" class="journal-ribbon journal-saved-tab '+(entry?.id===note.id&&note.id?'active':'')+'" data-journal-template="'+key+'" style="--tab-color:'+colors[i]+'" title="'+esc(t.explain)+'"><span>'+t.title+'</span></button>'}).join('');
  const saved=list.filter(e=>!e.data.draft&&!e.data.template),drafts=list.filter(e=>e.data.draft);
  aside.innerHTML=ownerHtml(role)+'<section class="journal-index-group journal-saved-group"><h3>Записи</h3>'+templatesHtml+saved.map((e,i)=>tab(e,i,false)).join('')+(!own&&!saved.length&&!list.some(e=>e.data.template)?'<p class="journal-index-empty">Сохранённых страниц пока нет.</p>':'')+'</section>'+(own?'<button type="button" class="journal-new" id="journalNew">＋ Добавить заметку</button>':'')+'<section class="journal-index-group journal-draft-group"><h3>Черновики:</h3>'+drafts.map((e,i)=>tab(e,i,true)).join('')+(!drafts.length?'<p class="journal-index-empty">Незаконченные страницы появятся здесь.</p>':'')+'</section>';
  aside.querySelectorAll('[data-journal-note]').forEach(b=>b.onclick=()=>navigate(role,b.dataset.journalNote));
  aside.querySelectorAll('[data-journal-template]').forEach(b=>b.onclick=()=>navigate(role,list.find(e=>e.data.template===b.dataset.journalTemplate)?.id||null,b.dataset.journalTemplate));
  if($('#journalNew'))$('#journalNew').onclick=()=>navigate(role,'new');
 }
 function open(role,noteId=null,template=null){
  clearTimeout(timer);selectedLayer=null;
  const own=getMe()?.role===role,list=notes(role),selected=noteId&&noteId!=='new'?list.find(n=>n.id===noteId):noteId==='new'||template?null:list.find(n=>n.data.template==='keep')||null;
  let note=selected?{...selected,data:{...selected.data}}:{kind:'note',author:role,visibility:template?'shared':'private',data:{title:templates[template]?.title||'Новая заметка',text:'',template,fields:{},files:[],layers:[],pageTheme:'classic',draft:true}};
  let recovered=false;
  if(own)try{const cached=JSON.parse(localStorage.getItem(recoveryKey(note))||'null');if(cached?.data&&(!selected||cached.updatedAt>selected.updated_at)){note.data=cached.data;note.visibility=cached.visibility;recovered=true}}catch{}
  note.data.layers=addPhotoLayers(note.data,getEntries());note.data.decorationFiles=[...new Set([...(note.data.decorationFiles||[]),...note.data.layers.filter(l=>l.kind==='photo').map(l=>l.fileId)])];note.data.pageTheme=pageTheme(note.data.pageTheme).id;
  current={role,own,note,revision:0};
  openPaper('<div class="journal-shell journal-'+role+'"><aside class="journal-index" id="journalIndex" aria-label="Записи и черновики"></aside><div class="journal-workspace" id="journalWorkspace"></div><div class="journal-popover" id="journalPopover" hidden role="dialog" aria-modal="false" aria-label="Оформление дневника"></div></div>','diary');
  $('#paperDialog').classList.add('journal-dialog');renderSidebar();renderPage(recovered);
 }
 function motifStyle(t){return t.id==='flowers'?"background-image:url('/assets/year/individual-diaries.webp');background-size:1181.54% 787.69%;background-position:18.49% 7.83%;":ornamentStyle(t.toy,t.sheet)}
 function watermark(){const t=pageTheme(current.note.data.pageTheme);return t.toy===null?'':[[12,13],[72,24],[32,47],[80,68],[15,83]].map(([x,y])=>'<span class="journal-watermark toy" style="'+motifStyle(t)+'left:'+x+'%;top:'+y+'%;" aria-hidden="true"></span>').join('')}
 function renderPage(recovered=false){
  const {note,own,role}=current,d=note.data,space=$('#journalWorkspace');
  if(!own&&!note.id){space.innerHTML='<article class="journal-sheet journal-empty-sheet"><div class="journal-sheet-heading"><h2>Страницы ещё впереди</h2></div><div class="journal-writing journal-empty-lines" aria-hidden="true"></div></article>';return}
  const fresh=d.title==='Новая заметка';
  const heading='<div class="journal-sheet-heading">'+(own?'<button type="button" id="journalTitleButton" title="Изменить название записи"><span id="journalLiveTitle">'+esc(d.title)+'</span></button>':'<h2>'+esc(d.title)+'</h2>')+'<span id="journalSymbol" aria-hidden="true"></span></div>';
  const titleEditor=own?'<div class="journal-title-editor" id="journalTitleEditor"><label><span>Название</span><input name="title" aria-label="Название записи" value="'+esc(fresh?'':d.title)+'" placeholder="Название этой страницы" '+(fresh?'':'readonly')+'></label><button type="button" id="journalTitleDone">'+(fresh?'Сохранить':'Изменить')+'</button></div>':'';
  const text=own?'<textarea class="journal-writing" id="journalText" name="text" aria-label="Текст записи" placeholder="Итак...." spellcheck="true">'+esc(d.text||'')+'</textarea>':'<div class="journal-writing journal-reading">'+esc(d.text||'')+'</div>';
  const questions=d.template==='answers'?'<details class="journal-questions" open><summary>Вопросы к себе</summary>'+prompts.map((p,i)=>'<label><span>'+p+'</span>'+(own?'<textarea class="journal-answer" name="prompt'+i+'" aria-label="'+p+'">'+esc(d.fields?.[promptKeys[i]]??d.fields?.[p]??'')+'</textarea>':'<p>'+esc(d.fields?.[promptKeys[i]]??d.fields?.[p]??'')+'</p>')+'</label>').join('')+'</details>':'';
  space.innerHTML=(own?'<form id="noteForm"><input type="hidden" name="visibility" value="'+(note.visibility==='private'?'private':'shared')+'"><div class="journal-controls"><button type="button" id="journalThemes">Оформление листа</button><details class="journal-visibility" id="journalVisibility"><summary id="journalVisibilityLabel">'+(note.visibility==='private'?'Личное моё':'Публично для нас двоих')+'</summary><div class="journal-visibility-menu"><button type="button" data-journal-access="private">Личное моё</button><button type="button" data-journal-access="shared">Публично для нас двоих</button></div></details></div>':'')+'<article class="journal-sheet" id="journalSheet" data-theme="'+d.pageTheme+'">'+heading+titleEditor+'<div class="journal-writing-area" id="journalWritingArea">'+watermark()+text+'<div class="journal-layers" id="journalLayers"></div></div>'+questions+'</article><div id="journalMedia"></div>'+(own?'<div class="journal-bottom-tools"><button type="button" id="journalAddSticker">Добавить стикер</button><button type="button" id="journalDraw">Добавить рисунок</button><label class="journal-media-tool">Добавить фото, видео, голос<input id="journalUpload" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime,audio/*" multiple aria-label="Добавить фото, видео, голос"></label><button class="journal-save-tool" type="submit">Сохранить запись</button></div><p id="noteStatus" class="status">'+(recovered?'Черновик восстановлен':d.draft?'Черновик':'Запись сохранена')+'</p></form>':'<div data-diary-reactions>'+reactionHtml(note)+'</div>');
  renderLayers();renderMedia();renderSymbol();
  if(!own){bindReactions($('#journalWorkspace'));return}
  const input=$('[name="title"]');
  function live(){$('#journalLiveTitle').textContent=input.value.trim()||'Новая страница'}
  function editTitle(){input.readOnly=false;$('#journalTitleDone').textContent='Сохранить';input.focus()}
  function commitTitle(){live();input.readOnly=true;$('#journalTitleDone').textContent='Изменить';dirty()}
  $('#journalTitleButton').onclick=editTitle;
  $('#journalTitleDone').onclick=()=>input.readOnly?editTitle():commitTitle();
  input.oninput=live;input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();commitTitle()}};
  $('#noteForm').oninput=()=>{fitText();dirty()};$('#noteForm').onsubmit=e=>{e.preventDefault();saveDraft(false)};
  $$('[data-journal-access]').forEach(b=>b.onclick=()=>{const value=b.dataset.journalAccess;$('[name="visibility"]').value=value;current.note.visibility=value;$('#journalVisibilityLabel').textContent=value==='private'?'Личное моё':'Публично для нас двоих';$('#journalVisibility').open=false;dirty()});
  $('#journalThemes').onclick=showThemes;$('#journalAddSticker').onclick=showStickers;$('#journalDraw').onclick=showDrawing;
  $('#journalUpload').onchange=async()=>{const ctx=current;try{const ids=await uploadFiles($('#journalUpload').files);if(current!==ctx)return;ctx.note.data.files=[...(ctx.note.data.files||[]),...ids];ctx.note.data.layers=addPhotoLayers(ctx.note.data,getEntries());ctx.note.data.decorationFiles=[...new Set([...(ctx.note.data.decorationFiles||[]),...ctx.note.data.layers.filter(l=>l.kind==='photo').map(l=>l.fileId)])];renderLayers();renderMedia();dirty()}catch(e){toast(e.message)}};
  live();fitText();if(recovered)timer=setTimeout(()=>saveDraft(),850);
 }
 function fitText(){const t=$('#journalText');if(!t)return;t.style.height='0';const step=Number.parseFloat(getComputedStyle(t).lineHeight)||38;t.style.height=(Math.max(12,Math.ceil((t.scrollHeight-6)/step))*step+6)+'px'}
 function renderSymbol(){const el=$('#journalSymbol'),s=current?.note.data.symbol;if(!el||!s)return;el.className='toy journal-note-symbol';el.style.cssText=ornamentStyle(s.toy,s.sheet)}
 function renderMedia(){if(!current||!$('#journalMedia'))return;const d=current.note.data,decor=new Set([...(d.decorationFiles||[]),...(d.customStickers||[]),...d.layers.map(l=>l.fileId).filter(Boolean)]);$('#journalMedia').innerHTML=mediaHtml((d.files||[]).filter(id=>!decor.has(id)))}
 function renderLayers(){
  const host=$('#journalLayers');if(!host||!current)return;
  const {note,own}=current;
  host.innerHTML=note.data.layers.map((l,i)=>'<div class="journal-layer '+(l.id===selectedLayer?'selected':'')+'" data-layer="'+esc(l.id)+'" style="left:'+l.x+'%;top:'+l.y+'%;width:'+l.w+'%;transform:translate(-50%,-50%) rotate('+l.angle+'deg)" '+(own?'tabindex="0" role="button" aria-label="Переместить '+(l.fileId?'рисунок или наклейку':l.builtin?esc(journalSticker(l.builtin)?.name||'наклейку'):esc(ornamentTitle(l.toy,l.sheet)))+'"':'')+'>'+(l.builtin?journalStickerArt(l.builtin):l.fileId?'<img draggable="false" src="/api/file/'+encodeURIComponent(l.fileId)+'" alt="'+(l.kind==='drawing'?'Наш рисунок':l.kind==='photo'?'Наше фото':'Своя наклейка')+'">':'<span class="toy" style="'+ornamentStyle(l.toy,l.sheet)+'"></span>')+(own?'<button type="button" class="layer-remove" aria-label="Удалить элемент '+(i+1)+'">×</button><button type="button" class="layer-resize" aria-label="Изменить размер элемента '+(i+1)+'" title="Потяни уголок для изменения размера"><span aria-hidden="true">↔</span></button>':'')+'</div>').join('');
  if(!own)return;
  host.querySelectorAll('[data-layer]').forEach(el=>{
   const layer=note.data.layers.find(l=>l.id===el.dataset.layer);let start=null,moved=false;
   el.querySelector('.layer-remove').onclick=e=>{e.stopPropagation();note.data.layers=note.data.layers.filter(l=>l.id!==layer.id);selectedLayer=null;renderLayers();hideLayerTools();dirty()};
   const handle=el.querySelector('.layer-resize');let sizing=null;
   handle.onpointerdown=e=>{e.stopPropagation();e.preventDefault();selectedLayer=layer.id;host.querySelectorAll('.journal-layer').forEach(n=>n.classList.toggle('selected',n===el));sizing={x:e.clientX,y:e.clientY,w:layer.w,page:$('#journalWritingArea').getBoundingClientRect().width,angle:layer.angle};handle.setPointerCapture(e.pointerId);showLayerTools()};
   handle.onpointermove=e=>{if(!sizing)return;e.stopPropagation();layer.w=resizedLayerWidth(sizing.w,e.clientX-sizing.x,e.clientY-sizing.y,sizing.page,sizing.angle);el.style.width=layer.w+'%'};
   handle.onpointerup=handle.onpointercancel=e=>{e.stopPropagation();if(sizing){sizing=null;dirty()}};
   handle.onclick=e=>e.stopPropagation();
   handle.onkeydown=e=>{if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','-'].includes(e.key))return;e.preventDefault();e.stopPropagation();layer.w=clamp(layer.w+(['ArrowDown','ArrowLeft','-'].includes(e.key)?-1:1)*(e.shiftKey?5:1),3,150);el.style.width=layer.w+'%';dirty()};
   el.onpointerdown=e=>{if(e.target.closest('button'))return;selectedLayer=layer.id;host.querySelectorAll('.journal-layer').forEach(n=>n.classList.toggle('selected',n===el));start={x:e.clientX,y:e.clientY,lx:layer.x,ly:layer.y};moved=false;el.setPointerCapture(e.pointerId);e.preventDefault();showLayerTools()};
   el.onpointermove=e=>{if(!start)return;const r=$('#journalWritingArea').getBoundingClientRect();layer.x=clamp(start.lx+(e.clientX-start.x)*100/r.width,4,96);layer.y=clamp(start.ly+(e.clientY-start.y)*100/r.height,3,97);el.style.left=layer.x+'%';el.style.top=layer.y+'%';moved=true};
   el.onpointerup=el.onpointercancel=()=>{if(start&&moved)dirty();start=null};
   el.onkeydown=e=>{if(e.target!==el)return;if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();el.querySelector('.layer-remove').click();return}const d={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2]}[e.key];if(d){e.preventDefault();layer.x=clamp(layer.x+d[0],4,96);layer.y=clamp(layer.y+d[1],3,97);renderLayers();dirty()}};
  });
 }
 function hideLayerTools(){$('#journalLayerTools')?.remove()}
 function showLayerTools(){
  hideLayerTools();const tools=document.createElement('div');tools.id='journalLayerTools';tools.className='journal-layer-tools';tools.innerHTML='<span>Выбранный элемент</span><button type="button" data-adjust="smaller" aria-label="Уменьшить элемент">−</button><button type="button" data-adjust="larger" aria-label="Увеличить элемент">＋</button><button type="button" data-adjust="rotate" aria-label="Повернуть элемент">Повернуть</button><button type="button" data-adjust="done">Готово</button>';$('#journalWritingArea').after(tools);
  tools.querySelectorAll('button').forEach(b=>b.onclick=()=>{const l=current.note.data.layers.find(l=>l.id===selectedLayer);if(!l)return;if(b.dataset.adjust==='done'){selectedLayer=null;hideLayerTools();renderLayers();return}if(b.dataset.adjust==='rotate')l.angle=l.angle>=165?-180:l.angle+15;else l.w=clamp(l.w+(b.dataset.adjust==='larger'?3:-3),3,150);renderLayers();dirty()});
 }
 function addLayer(layer){const d=current.note.data;const l=cleanLayer({id:crypto.randomUUID(),x:65,y:35,w:24,angle:-4,...layer});d.layers.push(l);selectedLayer=l.id;renderLayers();hidePopover();showLayerTools();dirty()}
 function popover(title,html){const p=$('#journalPopover');p.innerHTML='<div class="journal-popover-head"><h3>'+title+'</h3><button type="button" id="journalPopoverClose" aria-label="Закрыть окно оформления">×</button></div>'+html;p.hidden=false;$('#journalPopoverClose').onclick=hidePopover;$('#journalPopoverClose').focus();p.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();hidePopover()}};}
 function hidePopover(){if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl=null}const p=$('#journalPopover');if(p){p.hidden=true;p.innerHTML=''}}
 function showStickers(){
  const choices=[...ornamentRows().flat(),...[0,1,2,3].map(toy=>({toy,sheet:4}))];let pending=null;
  popover('Стикеры для нашей страницы','<div class="journal-sticker-grid">'+choices.map(s=>'<button type="button" data-journal-sticker="'+s.sheet+':'+s.toy+'" aria-pressed="false" aria-label="'+esc(ornamentTitle(s.toy,s.sheet))+'"><span class="toy" style="'+ornamentStyle(s.toy,s.sheet)+'"></span></button>').join('')+extraJournalStickers.map(s=>'<button type="button" data-extra-sticker="'+s.key+'" aria-pressed="false" aria-label="'+s.name+'">'+journalStickerArt(s.key)+'</button>').join('')+'<label class="journal-own-sticker">＋<span>Свой стикер</span><input id="journalStickerUpload" type="file" accept="image/png,image/webp" aria-label="Загрузить свой стикер"></label></div><div class="journal-sticker-confirm"><span id="journalStickerSelection">Выбери стикер</span><button type="button" class="button wine" id="journalStickerAdd" disabled>Добавить</button></div>');
  function select(b,layer,name){pending=layer;$$('#journalPopover [aria-pressed]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));$('#journalStickerSelection').textContent=name;$('#journalStickerAdd').disabled=false}
  $$('[data-journal-sticker]').forEach(b=>b.onclick=()=>{const [sheet,toy]=b.dataset.journalSticker.split(':').map(Number);select(b,{sheet,toy},ornamentTitle(toy,sheet))});
  $$('[data-extra-sticker]').forEach(b=>b.onclick=()=>select(b,{builtin:b.dataset.extraSticker},journalSticker(b.dataset.extraSticker).name));
  $('#journalStickerUpload').onchange=()=>{const file=$('#journalStickerUpload').files[0];if(!file)return;if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=URL.createObjectURL(file);select(null,{file},file.name);$('#journalStickerSelection').innerHTML='<img src="'+previewUrl+'" alt="Выбранный стикер"><span>'+esc(file.name)+'</span>'};
  $('#journalStickerAdd').onclick=async()=>{if(!pending)return;const ctx=current,b=$('#journalStickerAdd');b.disabled=true;try{if(pending.file){const ids=await uploadFiles([pending.file]);if(current!==ctx)return;if(!ids.length){b.disabled=false;return}for(const fileId of ids){ctx.note.data.files=[...(ctx.note.data.files||[]),fileId];ctx.note.data.decorationFiles=[...(ctx.note.data.decorationFiles||[]),fileId];addLayer({fileId,kind:'sticker'})}}else addLayer(pending)}catch(e){toast(e.message);b.disabled=false}};
 }
 function showThemes(){
  const d=current.note.data;
  popover('Оформление страницы','<div class="journal-theme-grid">'+journalThemes.map(t=>'<button type="button" class="journal-theme-choice '+(t.id===d.pageTheme?'active':'')+'" data-page-theme="'+t.id+'" aria-pressed="'+String(t.id===d.pageTheme)+'"><span class="journal-theme-preview">'+(t.toy===null?'':('<span class="toy" style="'+motifStyle(t)+'"></span>'))+'</span><span>'+t.name+'</span></button>').join('')+'</div><div class="journal-theme-footer"><button type="button" class="button wine" id="journalThemeDone">Сохранить</button></div>');
  $$('[data-page-theme]').forEach(b=>b.onclick=()=>{current.note.data.pageTheme=b.dataset.pageTheme;$('#journalSheet').dataset.theme=current.note.data.pageTheme;$$('#journalWritingArea .journal-watermark').forEach(el=>el.remove());$('#journalWritingArea').insertAdjacentHTML('afterbegin',watermark());$$('[data-page-theme]').forEach(el=>{el.classList.toggle('active',el===b);el.setAttribute('aria-pressed',String(el===b))});dirty()});
  $('#journalThemeDone').onclick=()=>{hidePopover();dirty()};
 }
 function showDrawing(){
  popover('Рисунок на нашей странице','<div class="journal-drawing-controls"><label>Инструмент<select id="journalBrush" aria-label="Инструмент"><option value="pen">Ручка</option><option value="fountain">Перо</option><option value="pencil">Карандаш</option><option value="marker">Маркер</option><option value="eraser">Ластик</option></select></label><label>Цвет<input id="journalInk" aria-label="Цвет чернил" type="color" value="'+(current.role==='anya'?'#742c48':'#344e68')+'"></label><label>Толщина<input id="journalPenWidth" aria-label="Толщина линии" type="range" min="1" max="20" value="3"></label><label>Прозрачность<input id="journalOpacity" aria-label="Непрозрачность чернил" type="range" min="5" max="100" value="100"><output id="journalOpacityValue">100%</output></label><button type="button" id="journalDrawUndo" aria-label="Отменить штрих" disabled>Назад</button><button type="button" id="journalDrawRedo" aria-label="Вернуть штрих" disabled>Вперёд</button></div><canvas id="journalDrawingCanvas" width="900" height="600" aria-label="Лист для рисунка"></canvas><div class="journal-drawing-actions"><button type="button" id="journalDrawClear">Очистить</button><button type="button" class="button wine" id="journalDrawingDone">Добавить рисунок</button></div><p class="journal-help">На лист добавится рисунок без фона.</p>');
  const ctx=current,c=$('#journalDrawingCanvas'),ink=c.getContext('2d'),history=createUndoHistory(ink.getImageData(0,0,c.width,c.height));let down=false,points=[],base=null,brush=null,color='';
  const point=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
  function buttons(){$('#journalDrawUndo').disabled=!history.canUndo;$('#journalDrawRedo').disabled=!history.canRedo}
  function restore(frame){ink.save();ink.globalAlpha=1;ink.globalCompositeOperation='source-over';ink.putImageData(frame,0,0);ink.restore();buttons()}
  function paint(){ink.putImageData(base,0,0);ink.globalCompositeOperation=brush.tool==='eraser'?'destination-out':'source-over';ink.globalAlpha=brush.alpha;ink.strokeStyle=ink.fillStyle=color;ink.lineWidth=brush.width;ink.lineCap=brush.cap;ink.lineJoin='round';ink.shadowColor=color;ink.shadowBlur=brush.blur;
   if(brush.tool==='fountain'){ink.beginPath();for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dist=Math.hypot(b[0]-a[0],b[1]-a[1]),steps=Math.max(1,Math.ceil(dist/1.5));for(let j=0;j<=steps;j++){const p=j/steps;const x=a[0]+(b[0]-a[0])*p,y=a[1]+(b[1]-a[1])*p;ink.moveTo(x+brush.width*.8*Math.cos(-.65),y+brush.width*.8*Math.sin(-.65));ink.ellipse(x,y,brush.width*.8,Math.max(.5,brush.width*.26),-.65,0,Math.PI*2)}}ink.fill()}
   else{ink.beginPath();points.forEach(([x,y],i)=>i?ink.lineTo(x,y):ink.moveTo(x,y));ink.stroke()}ink.shadowBlur=0;}
  c.onpointerdown=e=>{down=true;base=ink.getImageData(0,0,c.width,c.height);brush=brushSettings($('#journalBrush').value,$('#journalPenWidth').value,Number($('#journalOpacity').value)/100);color=$('#journalInk').value;const p=point(e);points=[p,[p[0]+.1,p[1]+.1]];c.setPointerCapture(e.pointerId);paint();e.preventDefault()};
  c.onpointermove=e=>{if(down){points.push(point(e));paint()}};
  c.onpointerup=c.onpointercancel=()=>{if(!down)return;down=false;history.push(ink.getImageData(0,0,c.width,c.height));buttons()};
  $('#journalOpacity').oninput=()=>$('#journalOpacityValue').textContent=$('#journalOpacity').value+'%';
  $('#journalDrawUndo').onclick=()=>restore(history.undo());$('#journalDrawRedo').onclick=()=>restore(history.redo());
  $('#journalDrawClear').onclick=()=>{ink.clearRect(0,0,c.width,c.height);history.push(ink.getImageData(0,0,c.width,c.height));buttons()};
  const normalKey=$('#journalPopover').onkeydown;$('#journalPopover').onkeydown=e=>{normalKey?.(e);if(!(e.ctrlKey||e.metaKey))return;if(e.key.toLowerCase()==='z'){e.preventDefault();restore(e.shiftKey?history.redo():history.undo())}if(e.key.toLowerCase()==='y'){e.preventDefault();restore(history.redo())}};
  $('#journalDrawingDone').onclick=async()=>{const pixels=ink.getImageData(0,0,c.width,c.height).data;if(!pixels.some((v,i)=>i%4===3&&v)){toast('Нарисуй что-нибудь на листе');return}const button=$('#journalDrawingDone');button.disabled=true;try{const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));const ids=await uploadFiles([new File([blob],'Рисунок без фона.png',{type:'image/png'})]);if(current!==ctx)return;for(const fileId of ids){ctx.note.data.files=[...(ctx.note.data.files||[]),fileId];ctx.note.data.decorationFiles=[...(ctx.note.data.decorationFiles||[]),fileId];addLayer({fileId,kind:'drawing',w:45,x:55,y:40})}}catch(e){toast(e.message);button.disabled=false}};
 }
 function refreshReactions(){const el=$('[data-diary-reactions]');if(el&&current?.note.id){const note=getEntries().find(e=>e.id===current.note.id)||current.note;el.innerHTML=reactionHtml(note);bindReactions(el)}}
 return {open,saveDraft,beforeClose,refreshReactions,newNote:async(visibility='private')=>{await navigate(getMe()?.role,'new');if(current?.own){current.note.visibility=visibility;$('[name="visibility"]').value=visibility;$('#journalVisibilityLabel').textContent=visibility==='private'?'Личное моё':'Публично для нас двоих'}}};
}
