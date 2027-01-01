import {createGiftAnimation} from './gift-animation.js';
import {createCalendar} from './calendar.js?v=24';
import {createMonthWorkspace} from './month-workspace.js?v=24';
import {cabinetDoors} from './year-cabinet.js';
import {createJournalEditor} from './journal-editor.js?v=24';
import {initHopeCharm} from './hope-charm.js';
import {chooseWishSymbol} from './wish-symbols.js';
import {initDiaryCandle} from './diary-candle.js';
import {mainWishRows} from './main-wishes.js?v=24';
import {ornamentStyle,ornamentTitle,ornamentRows} from './ornaments.js?v=3';
import {initPullScroll} from './pull-scroll.js?v=2';
import {initSparklerScene} from './sparklers.js?v=24';
import {questions,dateIdeas,foodIdeas,surpriseIdeas} from './ideas.js';
import {kyivDateTimeISO,countdownParts,paperTitle} from './chapter-utils.js';
export function initChapter(root=document){
const $=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)];
const embedded=root!==document;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const names={anya:'Аня',roma:'Рома'},months=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'],states={planned:'Запланировали',trying:'В процессе',done:'Сделано',moved:'Перенесли'};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let me=null,entries=[],toastTimer,pendingToy=null,paperContext=null,journal=null,paperRevealTimer=null;
const openCabinetCells=new Set();
try{for(const i of JSON.parse(sessionStorage.getItem('our-open-months')||'[]'))if(Number.isInteger(i)&&i>=0&&i<12)openCabinetCells.add(i)}catch{}
const records=kind=>entries.filter(e=>e.kind===kind&&!e.data.archived);
const mine=e=>e.author===me?.role;
const title=e=>e.data.title||e.data.text?.slice(0,55)||'Наша записка';
const meta=e=>names[e.author]+' · '+new Date(e.updated_at).toLocaleDateString('ru-RU')+(e.visibility==='private'?' · Только мне':'');
function toast(text){$('#toast').textContent=text;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,4000)}
async function request(path,options={}){
 const response=await fetch(path,{...options,headers:{...(options.body&&typeof options.body==='string'?{'Content-Type':'application/json'}:{}),...options.headers}});
 const result=await response.json();if(!response.ok)throw Object.assign(new Error(result.error||'Не удалось сохранить'),{status:response.status});return result;
}
function allowed(){if(!me?.role){location.replace('/');return false}return true}
async function refresh(){if(!me?.role)return;entries=(await request('/api/entries')).entries;render()}
async function put(kind,data,visibility='shared',old=null){
 if(!allowed())throw new Error('Войди, чтобы сохранить');
 const result=await request('/api/entries',{method:'POST',body:JSON.stringify({id:old?.id,kind,data,visibility,version:old?.version})});
 const i=entries.findIndex(e=>e.id===result.entry.id);if(i<0)entries.unshift(result.entry);else entries[i]=result.entry;render();return result.entry;
}
async function action(fn){try{return await fn()}catch(e){toast(e.message);return null}}
function mediaHtml(files=[]){return '<div class="media-grid">'+files.map(id=>{const f=entries.find(e=>e.id===id);if(!f)return'';const url='/api/file/'+encodeURIComponent(id),type=f.data.type||'';if(type.startsWith('image/'))return '<img src="'+url+'" alt="'+esc(f.data.name)+'" loading="lazy">';if(type.startsWith('video/'))return '<video controls preload="metadata" src="'+url+'"></video>';if(type.startsWith('audio/'))return '<audio controls preload="metadata" src="'+url+'"></audio>';return''}).join('')+'</div>'}
function uploadButton(id='uploadFiles'){return '<label class="button media-add">Добавить фото, видео, голос<input id="'+id+'" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime,audio/*" multiple></label>'}
async function uploadFiles(files){const ids=[];for(const f of files){if(f.size>30*1024*1024){toast('Выбери файл меньше 30 МБ');continue}toast('Сохраняю '+f.name);const out=await request('/api/upload',{method:'POST',headers:{'Content-Type':f.type,'X-File-Name':encodeURIComponent(f.name)},body:f});ids.push(out.id)}await refresh();return ids}
const dialog=$('#paperDialog');
function openPaper(html,kind=''){clearTimeout(paperRevealTimer);paperRevealTimer=null;paperContext=kind;dialog.className='paper-dialog'+(kind==='diary'?' diary-dialog':kind==='capsule'?' capsule-dialog':kind==='calendar'?' calendar-dialog':'');$('#dialogContent').innerHTML=html;if(embedded)dialog.querySelectorAll('a[href]').forEach(a=>a.href=a.href.replace('return_to=%2Fnew-year%2F','return_to=%2F'));if(!dialog.open)dialog.showModal();dialog.scrollTop=0}
function closePaper(){clearTimeout(paperRevealTimer);paperRevealTimer=null;if(paperContext==='diary')journal?.beforeClose();dialog.close();paperContext=null}
dialog.querySelector('.close-dialog').onclick=closePaper;
dialog.addEventListener('cancel',e=>{e.preventDefault();closePaper()});
function field(label,name,value='',type='text'){return '<label class="field"><span>'+label+'</span><input name="'+name+'" type="'+type+'" value="'+esc(value)+'"></label>'}
function options(map,selected){return Object.entries(map).map(([v,t])=>'<option value="'+v+'"'+(String(selected)===String(v)?' selected':'')+'>'+esc(t)+'</option>').join('')}
function simpleForm(kind,initial={},old=null){
 if(!allowed())return;
 const labels={goal:'Наш план',wish:'Наше желание',rule:'Новая договорённость',dream:'Большая мечта',event:'Наша дата',memory:'Наше воспоминание',spark:'Пусть это сбудется',ornament:'Наша игрушка',idea:'Наша подсказка'};
 let files=[...(initial.files||[])];
 const goal=kind==='goal',event=kind==='event',rule=kind==='rule';
 openPaper((old?'<p class="eyebrow">Дополняем нашу историю</p>':'')+'<h2>'+labels[kind]+'</h2><form id="entryForm">'+field(kind==='memory'?'Название воспоминания (можно оставить без подписи)':'Название','title',initial.title||'')+'<label class="field"><span>'+(rule?'Что именно предлагаем попробовать?':'Записка')+'</span><textarea name="text">'+esc(initial.text||'')+'</textarea></label>'+(goal?field('Наш первый шаг','step',initial.step||'')+'<label class="field"><span>Месяц</span><select name="month"><option value="">Пока без месяца</option>'+options(Object.fromEntries(months.map((m,i)=>[i,m])),initial.month)+'</select></label><label class="field"><span>Как продвигаемся</span><select name="status">'+options(states,initial.status||'planned')+'</select></label>':'')+(event?field('Дата','date',initial.date||'2027-01-01','date'):'')+(rule?field('Когда вернёмся к обсуждению','reviewAt',initial.reviewAt||'','date'):'')+'<div id="formFiles">'+mediaHtml(files)+'</div>'+(kind==='memory'?uploadButton():'')+'<div class="dialog-actions"><button class="button wine" type="submit">Сохранить</button><button class="text-link" type="button" id="cancelForm">Отмена</button></div><p id="formStatus" class="status"></p></form>');
 $('#cancelForm').onclick=closePaper;
 if($('#uploadFiles'))$('#uploadFiles').onchange=()=>action(async()=>{files.push(...await uploadFiles($('#uploadFiles').files));$('#formFiles').innerHTML=mediaHtml(files)});
 $('#entryForm').onsubmit=e=>{e.preventDefault();action(async()=>{const form=new FormData(e.target),data={...initial,...Object.fromEntries(form),files};data.title=paperTitle(kind,data.title,data.text,files.length>0);if(!data.title){$('#formStatus').textContent='Добавь название';return}if(goal){data.symbol=chooseWishSymbol(data);data.month=data.month===''?'':Number(data.month);if(old&&old.data.month!==data.month){data.movedFrom=old.data.month;data.moves=[...(old.data.moves||[]),{from:old.data.month,to:data.month,at:new Date().toISOString()}];if(data.status!=='done')data.status='moved'}if(data.status==='done')data.completedAt=old?.data.completedAt||new Date().toISOString();}if(rule)data.votes=initial.votes||{};await put(kind,data,'shared',old);closePaper();toast('Сохранено для нас обоих')})};
}
function reactionHtml(e){
 const reaction=records('reaction').find(r=>r.author===me?.role&&r.data.target===e.id),count=records('comment').filter(r=>r.data.target===e.id).length;
 return '<div class="reaction-row">'+[['important','Мне это тоже важно'],['discuss','Хочу обсудить'],['start','Давай начнём с этого']].map(([key,label])=>'<button class="chip '+(reaction?.data.value===key?'active':'')+'" data-react="'+e.id+'" data-value="'+key+'">'+label+'</button>').join('')+'<button class="chip comment-indicator '+(count?'has-new':'')+'" data-comments="'+e.id+'">Обсудить'+(count?' · '+count:'')+'</button></div>';
}
function bindReactions(scope=root){
 scope.querySelectorAll('[data-react]').forEach(b=>b.onclick=()=>action(async()=>{const old=records('reaction').find(r=>r.author===me?.role&&r.data.target===b.dataset.react);await put('reaction',{target:b.dataset.react,value:b.dataset.value},'shared',old);toast('Отметка сохранена');if(paperContext==='record')showRecord(entries.find(e=>e.id===b.dataset.react));else if(paperContext==='diary')journal.refreshReactions()}));
 scope.querySelectorAll('[data-comments]').forEach(b=>b.onclick=()=>comments(b.dataset.comments));
}
function comments(id){
 const e=entries.find(e=>e.id===id);if(!e)return;
 openPaper('<h2>Поговорим об этом</h2><p>'+esc(title(e))+'</p>'+records('comment').filter(c=>c.data.target===id).map(c=>'<div class="entry-card"><p class="entry-meta">'+meta(c)+'</p><p>'+esc(c.data.text)+'</p></div>').join('')+'<form id="commentForm"><label class="field"><span>Твой вопрос или мысль</span><textarea name="text" required></textarea></label><button class="button wine">Оставить</button></form>');
 $('#commentForm').onsubmit=ev=>{ev.preventDefault();action(async()=>{await put('comment',{target:id,text:new FormData(ev.target).get('text')});comments(id)})};
}
async function markStatus(e,status,extra={}){return action(async()=>{const out=await request('/api/status',{method:'POST',body:JSON.stringify({id:e.id,status,...extra})});entries[entries.findIndex(x=>x.id===e.id)]=out.entry;render();showRecord(out.entry)})}
function showRecord(e){
 if(!e)return;
 if(e.kind==='note'||e.kind==='shared_note'){sharedNoteView(e);return}
 const d=e.data;
 openPaper('<p class="eyebrow">'+esc(meta(e))+'</p><h2>'+esc(title(e))+'</h2>'+(d.locked?'<p>Этот конверт откроется '+esc(d.openAt)+'.</p>':'<p>'+esc(d.text||'')+'</p>'+(d.fields?Object.entries(d.fields).filter(([,v])=>v).map(([k,v])=>'<h3>'+esc(k)+'</h3><p>'+esc(v)+'</p>').join(''):'')+mediaHtml(d.files))+(d.step?'<p><strong>Первый шаг:</strong> '+esc(d.step)+'</p>':'')+(['goal','wish','dream'].includes(e.kind)?'<label class="field"><span>Как продвигаемся</span><select id="recordStatus">'+options(states,d.status||'planned')+'</select></label>':'')+reactionHtml(e)+(mine(e)&&e.kind!=='note'?'<div class="dialog-actions"><button class="text-link" id="editRecord">Дополнить</button><button class="chip" id="deleteRecord">Удалить</button></div>':''),'record');
 if($('#editRecord'))$('#editRecord').onclick=()=>e.kind==='capsule'?capsule(e.author,e.data.month??null):simpleForm(e.kind,d,e);
 if($('#deleteRecord'))$('#deleteRecord').onclick=()=>{openPaper('<h2>Удалить эту запись?</h2><p>'+esc(title(e))+'</p><div class="dialog-actions"><button class="button wine" id="confirmDelete">Удалить</button><button class="button" id="keepRecord">Оставить</button></div>');$('#keepRecord').onclick=()=>showRecord(e);$('#confirmDelete').onclick=()=>action(async()=>{await request('/api/entries/'+e.id,{method:'DELETE'});await refresh();closePaper()})};
 if($('#recordStatus'))$('#recordStatus').onchange=()=>{if(e.kind==='goal'&&$('#recordStatus').value==='moved'){openPaper('<h2>Перенесём наш план</h2><p>'+esc(title(e))+'</p><label class="field"><span>В какой месяц?</span><select id="moveMonth">'+options(Object.fromEntries(months.map((m,i)=>[i,m])),d.month)+'</select></label><button class="button wine" id="movePlan">Сохранить перенос</button>');$('#movePlan').onclick=()=>markStatus(e,'moved',{month:Number($('#moveMonth').value)});}else markStatus(e,$('#recordStatus').value)};
 if(d.movedFrom!==undefined&&d.movedFrom!==''){const info=document.createElement('p');info.className='moving-plan';info.textContent='Перенесли: '+months[d.movedFrom]+' → '+months[d.month];$('#dialogContent').append(info)}
 if(d.completedEarly){const info=document.createElement('p');info.className='early-label';info.textContent='Получилось раньше, чем планировали';$('#dialogContent').append(info)}
 if(e.kind==='wish'){
  const add=document.createElement('button');add.className='text-link';add.textContent='Добавить в наши планы';add.onclick=()=>simpleForm('goal',{title:title(e),text:e.data.text||'',status:'planned',sourceWish:e.id});$('#dialogContent').append(add);
 }
 bindReactions(dialog);
}
function sharedNoteForm(old=null){
 if(!allowed()||old&&!mine(old))return;
 const data=old?.data||{};
 openPaper('<div class="shared-editor"><p class="eyebrow">'+names[me.role]+' · Для нас двоих</p><h2>'+(old?'Наши мысли':'Новая заметка')+'</h2><form id="sharedNoteForm">'+field('Название','title',data.title||'')+'<label class="field"><span>Мысли, желания, чувства, предложения</span><textarea name="text" required placeholder="Что сказать друг другу?">'+esc(data.text||'')+'</textarea></label><div class="dialog-actions"><button type="submit" class="button wine">Сохранить заметку</button><button type="button" class="text-link" id="cancelShared">Отмена</button></div></form></div>','shared-editor');
 $('#cancelShared').onclick=closePaper;
 $('#sharedNoteForm').onsubmit=e=>{e.preventDefault();action(async()=>{const f=new FormData(e.target),text=String(f.get('text')||'').trim(),name=String(f.get('title')||'').trim()||text.slice(0,55);if(!text)return;await put(old?.kind||'shared_note',{...data,title:name,text,archived:false},'shared',old);closePaper();toast('Заметка сохранена для нас двоих')})};
}
function sharedNoteView(e){
 openPaper('<div class="shared-record"><p class="entry-meta">'+esc(meta(e))+'</p><h2>'+esc(title(e))+'</h2><div class="shared-record-text">'+esc(e.data.text||'')+'</div>'+Object.entries(e.data.fields||{}).filter(([,v])=>v).map(([k,v])=>'<h3>'+esc(k)+'</h3><p>'+esc(v)+'</p>').join('')+mediaHtml(e.data.files)+reactionHtml(e)+(mine(e)?'<div class="dialog-actions"><button type="button" class="text-link" id="editSharedRecord">Изменить</button><button type="button" class="text-link" id="removeSharedRecord">Удалить</button></div>':'')+'</div>','record');
 if($('#editSharedRecord'))$('#editSharedRecord').onclick=()=>sharedNoteForm(e);
 if($('#removeSharedRecord'))$('#removeSharedRecord').onclick=()=>confirmArchive(e);
 bindReactions(dialog);
}
function confirmArchive(e){
 if(!e||!mine(e))return;
 openPaper('<h2>Убрать эту запись?</h2><p>'+esc(title(e))+'</p><div class="dialog-actions"><button type="button" class="button wine" id="archiveConfirm">Убрать запись</button><button type="button" class="text-link" id="archiveCancel">Оставить</button></div>');
 $('#archiveCancel').onclick=closePaper;
 $('#archiveConfirm').onclick=()=>action(async()=>{const archived=await put(e.kind,{...e.data,archived:true},e.visibility,e);closePaper();clearTimeout(toastTimer);$('#toast').textContent='Запись убрана. ';const undo=document.createElement('button');undo.type='button';undo.textContent='Вернуть';$('#toast').append(undo);$('#toast').hidden=false;undo.onclick=()=>action(async()=>{await put(e.kind,{...e.data,archived:false},e.visibility,archived);toast('Запись возвращена')});toastTimer=setTimeout(()=>$('#toast').hidden=true,15000)});
}
// Fixed rows for the three agreed prompts; custom entries keep their own wording.
const promptRows=new Map([
 ['Уделять друг другу время без телефонов каждый день.',['Уделять друг другу время','без телефонов каждый день.']],
 ['Честно обсуждать границы в общении с другими людьми.',['Честно обсуждать границы в','общении с другими людьми.']],
 ['Возвращаться к тому, что осталось нерешённым или пока недоговорённым.',['Возвращаться к тому, что','осталось нерешённым или пока','недоговорённым.']]
]);
const promptCopy=text=>promptRows.has(text)?'<span class="fixed-prompt">'+promptRows.get(text).map(row=>'<span class="copy-line">'+esc(row)+'</span>').join(' ')+'</span>':esc(text);
const ruleIdeas=['Обсуждать решения, которые касаются нас обоих.','После важного разговора выбирать конкретный небольшой шаг или компромисс.','Уделять друг другу время без телефонов каждый день.','Оставлять место нежности, флирту, инициативе обоих, общей страсти.','Учитывать желания, уважать личные цели каждого.','Честно обсуждать границы в общении с другими людьми.','Возвращаться к тому, что осталось нерешённым или пока недоговорённым.','Устраивать друг другу небольшие романтические свидания и приятные сюрпризы.'];
function render(){

 const goals=records('goal').filter(e=>e.data.main);
 $('#mainGoals').innerHTML=mainWishRows(goals).map(wish=>'<div class="goal-line '+(wish.entry?'goal-saved':'')+'"><span class="toy goal-ornament" style="'+toyStyle(wish.toy,wish.sheet)+'" aria-hidden="true"></span><button '+(wish.entry?'data-record="'+wish.entry.id+'"':'data-propose="'+esc(wish.title)+'" data-wish-key="'+wish.key+'"')+'><strong>'+esc(wish.title)+'</strong>'+(wish.caption?'<span class="goal-caption">'+esc(wish.caption).replace(/\n/g,'<br>')+'</span>':'')+(wish.entry?'<small class="goal-status">'+states[wish.entry.data.status||'planned']+'</small>':'')+'</button></div>').join('');
 const commonIds=new Set(records('reaction').map(e=>e.data.target));
 const common=entries.filter(e=>!e.data.archived&&e.visibility==='shared'&&(e.kind==='shared_note'||commonIds.has(e.id)&&['note','goal','wish','dream'].includes(e.kind)));
 $('#commonList').innerHTML=common.length?common.map(e=>'<article class="common-note"><div class="common-note-author"><img src="../assets/hearts-cherry-metal.png" alt=""><span>'+esc(meta(e))+'</span></div><h3><button data-record="'+e.id+'">'+esc(title(e))+'</button></h3>'+(e.data.text?'<p class="common-note-excerpt">'+esc(e.data.text.slice(0,250))+(e.data.text.length>250?'…':'')+'</p>':'')+reactionHtml(e)+(mine(e)?'<div class="common-own-actions"><button data-edit-shared="'+e.id+'">Изменить</button><button data-remove-record="'+e.id+'">Удалить</button></div>':'')+'</article>').join(''):'<article class="common-note common-empty"><img class="common-keepsake" src="../assets/hearts-cherry-metal.png" alt="Наши соединённые сердца"><p>Наши мысли могут стать началом новой счастливой истории.</p><span>Откройте вкладку «Общие записи» и оставьте друг другу отклик.</span></article>';
 $('#browseShared').onclick=()=>listRecords(entries.filter(e=>!e.data.archived&&e.visibility==='shared'&&['shared_note','note'].includes(e.kind)),'То, чем мы поделились','shared_note');
 $('#addCommonNote').onclick=()=>sharedNoteForm();
 $('#rulesList').innerHTML=records('rule').length?records('rule').map(e=>'<article class="rule rule-sheet-card"><div class="rule-author">'+esc(meta(e))+'</div><h3>'+promptCopy(e.data.title)+'</h3>'+(e.data.text?'<p class="entry-meta">'+esc(e.data.text)+'</p>':'')+'<div class="votes">'+['anya','roma'].map(role=>'<label class="vote"><input type="checkbox" data-vote="'+e.id+'" data-role="'+role+'" '+(e.data.votes?.[role]?'checked':'')+' '+(me?.role!==role?'disabled':'')+'>'+names[role]+'</label>').join('')+(e.data.votes?.anya&&e.data.votes?.roma?'<img src="../assets/hearts-cherry-metal.png" alt="Согласились оба">':'')+'</div>'+(e.data.reviewAt?'<p class="entry-meta">Вернёмся к разговору '+esc(e.data.reviewAt)+'</p>':'')+(mine(e)?'<div class="rule-own-actions"><button data-edit-rule="'+e.id+'">Изменить</button><button data-remove-record="'+e.id+'">Удалить</button></div>':'')+'</article>').join(''):'<article class="rule-sheet-card rule-empty"><h3>С чего начнём?</h3><p>Предложи правило, новую традицию или маленький шаг навстречу друг другу.</p><span class="consent-copy fixed-copy"><span class="copy-line">Каждый сможет отметить своё</span> <span class="copy-line">личное согласие.</span></span></article>';
 $$('#rulesList [data-vote]').forEach(b=>b.onchange=()=>action(async()=>{const out=await request('/api/rule-vote',{method:'POST',body:JSON.stringify({id:b.dataset.vote,value:b.checked})});entries[entries.findIndex(e=>e.id===out.entry.id)]=out.entry;render()}));
 $('#summerPlans').innerHTML=records('goal').filter(e=>e.data.summer).map(e=>'<div class="summer-item"><button data-record="'+e.id+'">'+esc(title(e))+'</button><p class="entry-meta">'+states[e.data.status||'planned']+'</p></div>').join('')||'<div class="summer-item">Жить вместе.</div><div class="summer-item">Поехать куда-нибудь вдвоём.</div><div class="summer-item">Чаще бывать на речке.</div><div class="summer-item">Проводить больше времени вдвоём.</div>';
 $('#monthDoors').innerHTML=cabinetDoors(records('goal'),openCabinetCells);
 $('#memoryPreview').innerHTML=records('memory').slice(0,5).map(e=>{const f=(e.data.files||[]).map(id=>entries.find(r=>r.id===id)).find(f=>f?.data.type?.startsWith('image/'));return'<button class="memory-token" data-record="'+e.id+'">'+(f?'<img src="/api/file/'+f.id+'" alt="">':'<span class="toy" style="'+toyStyle(3)+'"></span>')+'<span>'+esc(title(e))+'</span></button>'}).join('');

 $$('[data-remove-record]').forEach(b=>b.onclick=()=>confirmArchive(entries.find(e=>e.id===b.dataset.removeRecord)));
 $$('[data-edit-shared]').forEach(b=>b.onclick=()=>{const e=entries.find(e=>e.id===b.dataset.editShared);if(['note','shared_note'].includes(e.kind))sharedNoteForm(e);else simpleForm(e.kind,e.data,e)});
 $$('[data-edit-rule]').forEach(b=>b.onclick=()=>{const e=entries.find(e=>e.id===b.dataset.editRule);simpleForm('rule',e.data,e)});
 renderCalendar();renderTree();renderCountdowns();bindRecordButtons();bindReactions();
}
function setCabinetOpen(index,opened,fromLeaf=false){
 const cell=$('[data-cabinet-cell="'+index+'"]');if(!cell)return;
 if(opened)openCabinetCells.add(index);else openCabinetCells.delete(index);
 cell.classList.toggle('is-open',opened);
 const toggle=cell.querySelector('[data-cabinet-toggle]');toggle.setAttribute('aria-expanded',String(opened));toggle.setAttribute('aria-label',months[index]+' — '+(opened?'закрыть':'открыть')+' дверцы');
 cell.querySelector('.cabinet-object').inert=!opened;
 cell.querySelectorAll('[data-cabinet-leaf]').forEach(leaf=>{leaf.disabled=!opened;leaf.setAttribute('aria-hidden',String(!opened));leaf.tabIndex=opened?0:-1});
 if(fromLeaf&&!opened)toggle.focus({preventScroll:true});
 try{sessionStorage.setItem('our-open-months',JSON.stringify([...openCabinetCells]))}catch{}
}
$('#monthDoors').addEventListener('click',event=>{
 const leaf=event.target.closest('[data-cabinet-leaf]');
 if(leaf){setCabinetOpen(Number(leaf.dataset.cabinetLeaf),false,true);return}
 const toggle=event.target.closest('[data-cabinet-toggle]');
 if(toggle){const index=Number(toggle.dataset.cabinetToggle);setCabinetOpen(index,!openCabinetCells.has(index));return}
 const object=event.target.closest('[data-open-month]');
 if(object&&openCabinetCells.has(Number(object.dataset.openMonth)))openMonth(Number(object.dataset.openMonth));
});
function bindRecordButtons(scope=root){scope.querySelectorAll('[data-record]').forEach(b=>b.onclick=()=>showRecord(entries.find(e=>e.id===b.dataset.record)));scope.querySelectorAll('[data-propose]').forEach(b=>b.onclick=()=>simpleForm('goal',{title:b.dataset.propose,main:true,status:'planned',...(b.dataset.wishKey?{wishKey:b.dataset.wishKey}:{})}))}
function listRecords(list,heading,addKind=null){
 openPaper('<h2>'+heading+'</h2>'+(addKind==='shared_note'?'<button id="addInList" class="button wine shared-list-add">Добавить заметку</button>':'')+(list.length?list.map(e=>'<article class="entry-card"><h3><button data-record="'+e.id+'">'+esc(title(e))+'</button></h3><p class="entry-meta">'+meta(e)+(e.data.status?' · '+states[e.data.status]:'')+''+'</p></article>').join(''):'<p class="empty">Здесь пока есть место для нашей первой записи.</p>')+(addKind&&addKind!=='shared_note'?'<button id="addInList" class="button wine">Добавить</button>':''));
 bindRecordButtons(dialog);if($('#addInList'))$('#addInList').onclick=()=>addKind==='shared_note'?sharedNoteForm():simpleForm(addKind);
}
function openMonth(month){if(allowed())monthWorkspace.open(month)}
const monthWorkspace=createMonthWorkspace({root,getEntries:()=>entries,getMe:()=>me,put,uploadFiles,openPaper,closePaper,mediaHtml,toast});

journal=createJournalEditor({root,getMe:()=>me,getEntries:()=>entries,put,uploadFiles,openPaper,mediaHtml,reactionHtml,bindReactions,partnerLink,toast});
function openDiary(role,id=null,template=null){journal.open(role,id,template)}
const toyNames=['Поезд','Ключик','Солнышко','Фотоаппарат','Собачка','Волк','Летучая мышь','Мишка','Варежка','Луна','Чашечка','Книжка','Подарок','Снежинка','Сердечко','Ёлочка'];
const toyStyle=ornamentStyle;
function renderTree(){
 const toys=records('ornament').filter(e=>!e.data.customOnly);
 const markup=attribute=>toys.map(e=>'<button class="hung-toy" '+attribute+'="'+e.id+'" style="left:'+Number(e.data.x||50)+'%;top:'+Number(e.data.y||50)+'%" aria-label="'+esc(e.data.title||'Украшение')+'"><span class="toy '+(e.data.customFile?'custom':'')+'" style="'+(e.data.customFile?'background-image:url(/api/file/'+e.data.customFile+');':toyStyle(e.data.toy||0,e.data.sheet||16))+'"></span></button>').join('');
 $('#hungOrnaments').innerHTML=markup('data-hung');$('#previewOrnaments').innerHTML=markup('data-preview-hung');
 $$('[data-preview-hung]').forEach(b=>b.onclick=()=>showRecord(entries.find(e=>e.id===b.dataset.previewHung)));
 $$('[data-hung]').forEach(b=>{
  let start=null,moved=false;const e=entries.find(e=>e.id===b.dataset.hung);
  b.onpointerdown=ev=>{if(!mine(e))return;start={x:ev.clientX,y:ev.clientY};moved=false;b.setPointerCapture(ev.pointerId);ev.stopPropagation()};
  b.onpointermove=ev=>{if(!start)return;const r=$('#treeStage').getBoundingClientRect();if(Math.hypot(ev.clientX-start.x,ev.clientY-start.y)>6)moved=true;if(moved){b.style.left=Math.max(8,Math.min(92,(ev.clientX-r.left)/r.width*100))+'%';b.style.top=Math.max(12,Math.min(90,(ev.clientY-r.top)/r.height*100))+'%'}};
  b.onpointerup=ev=>{ev.stopPropagation();if(start&&moved){action(()=>put('ornament',{...e.data,x:parseFloat(b.style.left),y:parseFloat(b.style.top)},'shared',e));start=null;return}start=null;showRecord(e)};
  b.onclick=ev=>{ev.stopPropagation();if(!mine(e))showRecord(e)};
 });
}
function initShelves(){
 const toyButton=({toy,sheet})=>'<button data-toy="'+toy+'" data-sheet="'+sheet+'" aria-label="'+ornamentTitle(toy,sheet)+'"><span class="toy" style="'+toyStyle(toy,sheet)+'"></span></button>';
 const customs=[...new Set(records('ornament').filter(e=>e.data.customFile).map(e=>e.data.customFile))];
 $('#ornamentShelves').innerHTML=ornamentRows().map((row,i)=>'<div class="shelf" tabindex="0" aria-label="Игрушки, ряд '+(i+1)+'">'+row.map(toyButton).join('')+'</div>').join('')+'<div class="shelf personal-shelf" tabindex="0" aria-label="Наши особенные игрушки">'+[0,1,2,3].map(toy=>toyButton({toy,sheet:4})).join('')+customs.map(id=>'<button data-custom="'+id+'" aria-label="Наша загруженная игрушка"><span class="toy custom" style="background-image:url(/api/file/'+id+')"></span></button>').join('')+'<div class="custom-toy-invitation"><button class="custom-plus" id="customToy" aria-label="Добавить свою уникальную игрушку">+</button><span class="custom-caption"><svg viewBox="0 0 75 45" aria-hidden="true"><path d="M72 37Q25 42 9 9m0 0 2 17M9 9l17 6"/></svg>Добавь свою<br>уникальную игрушку</span></div></div>';
 $$('.shelf').forEach(shelf=>shelf.addEventListener('wheel',event=>{if(Math.abs(event.deltaY)<=Math.abs(event.deltaX))return;const before=shelf.scrollLeft;shelf.scrollLeft+=event.deltaY;if(shelf.scrollLeft!==before)event.preventDefault()},{passive:false}));
 $$('[data-toy]').forEach(b=>b.onclick=()=>toyForm({toy:Number(b.dataset.toy),sheet:Number(b.dataset.sheet)}));
 $$('[data-custom]').forEach(b=>b.onclick=()=>toyForm({customFile:b.dataset.custom,files:[b.dataset.custom]}));
 $('#customToy').onclick=()=>{if(!allowed())return;openPaper('<h2>Наша особенная игрушка</h2><p>Выбери свою картинку. Лучше всего подойдёт PNG или WebP с прозрачным фоном.</p>'+uploadButton('customUpload'));$('#customUpload').accept='image/png,image/webp,image/jpeg';$('#customUpload').multiple=false;$('#customUpload').onchange=()=>action(async()=>{const ids=await uploadFiles($('#customUpload').files);if(ids[0])toyForm({customFile:ids[0],files:ids})})};
}
function toyForm(data){
 if(!allowed())return;
 openPaper('<h2>Что оставим на ёлке?</h2><form id="toyForm">'+field('Название игрушки','title',data.customFile?'Наша игрушка':ornamentTitle(data.toy,data.sheet||16))+'<label class="field"><span>Желание или пожелание</span><textarea name="text" placeholder="Можно оставить без надписи"></textarea></label><div class="dialog-actions"><button class="button wine">Сохранить, повесить</button><button type="button" class="text-link" id="toyNoText">Без надписи</button></div></form>');
 const place=(noText=false)=>{const f=new FormData($('#toyForm'));pendingToy={...data,title:f.get('title'),text:noText?'':f.get('text')};closePaper();$('#treeStage').scrollIntoView({behavior:reduce?'instant':'smooth',block:'center'});$('#treeStage').classList.add('placing');$('#treeHint').textContent='Коснись места на ёлке, куда повесить игрушку';};
 $('#toyForm').onsubmit=e=>{e.preventDefault();place()};$('#toyNoText').onclick=()=>place(true);
}
$('#treeStage').onclick=e=>{if(!pendingToy)return;const r=e.currentTarget.getBoundingClientRect(),data={...pendingToy,x:Math.max(8,Math.min(92,(e.clientX-r.left)/r.width*100)),y:Math.max(12,Math.min(90,(e.clientY-r.top)/r.height*100))};action(async()=>{await put('ornament',data);pendingToy=null;$('#treeStage').classList.remove('placing');$('#treeHint').textContent='Нажми на игрушку, чтобы прочитать записку';toast('Игрушка на нашей ёлке')})};
$('#openTree').onclick=()=>{initShelves();$('#treeDialog').showModal();sizeChest();renderTree()};
$('#treeDialog .close-dialog').onclick=()=>$('#treeDialog').close();
function sizeChest(){const stage=$('.chest-stage'),width=stage.getBoundingClientRect().width,opened=$('#ornamentCupboard').classList.contains('chest-open');stage.style.setProperty('--lid-height',(width/2)+'px');stage.style.height=(width*(opened&&width<650?.82:.5))+'px';}
function toggleChest(){const opening=$('#ornamentShelves').hidden;$('#ornamentShelves').hidden=!opening;$('#ornamentCupboard').classList.toggle('chest-open',opening);for(const id of ['#toggleChest','#chestLid'])$(id).setAttribute('aria-expanded',String(opening));$('#chestLid').disabled=opening;$('#chestLid').setAttribute('aria-hidden',String(opening));$('#toggleChest').textContent=opening?'Закрыть коробку с игрушками':'Открыть коробку с игрушками';sizeChest();}
$('#toggleChest').onclick=toggleChest;$('#chestLid').onclick=toggleChest;
const chestResize=new ResizeObserver(sizeChest);chestResize.observe($('#ornamentCupboard'));
$('#treeDialog').addEventListener('close',()=>{pendingToy=null;$('#treeStage').classList.remove('placing');$('#treeHint').textContent='';});
const calendar=createCalendar({root,getEntries:()=>entries,getMe:()=>me,put,allowed,openPaper,closePaper,toast});
function renderCalendar(){calendar.render()}
function settings(name){return records('setting').find(e=>e.data.name===name)}
function mainCountdown(){return records('setting').find(e=>e.data.name==='countdown'&&e.data.primary!==false)}
function counterMarkup(date){const part=countdownParts(date);return part.values.map((v,i)=>'<div><strong>'+String(v).padStart(2,'0')+'</strong><small>'+['ДНЕЙ','ЧАСОВ','МИНУТ','СЕКУНД'][i]+'</small></div>').join('')}
function renderCountdowns(){
 const main=mainCountdown(),others=records('setting').filter(e=>e.data.name==='countdown'&&e.id!==main?.id);
 $('#extraCountdowns').innerHTML=others.map(e=>'<button class="extra-countdown" data-countdown="'+e.id+'"><span>'+esc(e.data.title)+'</span><span class="countdown" data-counter="'+e.id+'">'+counterMarkup(e.data.date)+'</span><small>Нажми, чтобы изменить</small></button>').join('');
 $$('[data-countdown]').forEach(b=>b.onclick=()=>countdownForm(entries.find(e=>e.id===b.dataset.countdown)));
 countdownTick();
}
function countdownTick(){
 const d=mainCountdown()?.data||{title:'До нашего нового начала',date:'2027-01-01T00:00:00+02:00'};
 $('#countdownTitle').textContent=d.title;$('#countdown').innerHTML=counterMarkup(d.date);
 $$('[data-counter]').forEach(el=>{const e=entries.find(r=>r.id===el.dataset.counter);if(e)el.innerHTML=counterMarkup(e.data.date)});
}
function countdownForm(old=null,additional=false){
 if(!allowed())return;
 const editable=old&&mine(old)?old:null,d=old?.data||{};
 openPaper('<h2>'+ (additional?'Ещё один важный день':'До нашего события')+'</h2><form id="countdownForm">'+field('Название','title',d.title||(additional?'До нашей встречи':'До нашего нового начала'))+field('Дата и время по Киеву','date',(d.date||'2027-01-01T00:00').slice(0,16),'datetime-local')+'<label class="vote"><input type="checkbox" name="primary" '+(!additional&&d.primary!==false?'checked':'')+'>Главный отсчёт</label><div class="dialog-actions"><button class="button wine">Сохранить</button></div></form>');
 $('#countdownForm').onsubmit=e=>{e.preventDefault();action(async()=>{const f=new FormData(e.target);await put('setting',{name:'countdown',title:String(f.get('title')||'Наш важный день').trim(),date:kyivDateTimeISO(String(f.get('date'))),primary:f.has('primary')},'shared',editable);renderCountdowns();closePaper();toast('Наш важный день сохранён')})};
}
$('#editCountdown').onclick=()=>countdownForm(mainCountdown());
$('#addCountdown').onclick=()=>countdownForm(null,true);
function capsule(role,month=null){
 if(!role){account();return}
 const old=records('capsule').find(e=>e.author===role&&(month===null?e.data.month==null:e.data.month===month)),d=old?.data||{};
 if(me?.role!==role){if(old)showRecord(old);else openPaper('<h2>Письмо '+names[role]+'</h2><p>Тёплое письмо ещё впереди.</p>');return}
 let files=d.files||[];
 openPaper('<div class="capsule-letter"><span class="letter-metal-corner" aria-hidden="true"></span><h2>'+ (month===null?'Письмо от '+(role==='anya'?'Ани':'Ромы'):months[month]+' · капсула')+'</h2><form id="capsuleForm">'+field('Название письма','title',d.title||'Нам будущим')+'<label class="field"><span>Что хочется сохранить для нас двоих?</span><textarea name="text" required>'+esc(d.text||'')+'</textarea></label>'+field('Когда открыть','openAt',d.openAt||'2027-12-31','date')+'<label class="field"><span>Кому доступно это письмо</span><select name="visibility"><option value="private">Личное только для меня</option><option value="shared" '+(old?.visibility==='shared'?'selected':'')+'>Для нас двоих после выбранной даты</option></select></label><div id="capsuleFiles">'+mediaHtml(files)+'</div>'+uploadButton('capsuleUpload')+'<div class="dialog-actions"><button class="button wine">Сохранить и запечатать конверт</button></div></form></div>','capsule');
 const capsuleUpload=$('#capsuleUpload'),capsuleMedia=$('#capsuleFiles'),capsuleSave=$('#capsuleForm button[type=submit]')||$('#capsuleForm .wine');capsuleUpload.onchange=()=>action(async()=>{capsuleSave.disabled=true;try{files.push(...await uploadFiles(capsuleUpload.files));if(capsuleMedia.isConnected)capsuleMedia.innerHTML=mediaHtml(files)}finally{capsuleSave.disabled=false}});
 $('#capsuleForm').onsubmit=e=>{e.preventDefault();action(async()=>{const f=new FormData(e.target);await put('capsule',{...Object.fromEntries(f),month,files,sealed:true},f.get('visibility'),old);closePaper();toast('Наш конверт сохранён')})};
}
$$('[data-capsule]').forEach(b=>b.onclick=()=>capsule(b.dataset.capsule));
function shake(el){el.classList.remove('shaking');void el.offsetWidth;el.classList.add('shaking');setTimeout(()=>el.classList.remove('shaking'),1200)}
$('#shakeWish').onclick=()=>{clearTimeout(paperRevealTimer);shake($('#shakeWish'));const list=records('wish').filter(e=>e.data.status!=='done');paperRevealTimer=setTimeout(()=>{if(!list.length){openPaper('<h2>Оставим первую записку?</h2><p>Запишем то, о чём мечтаем.</p><button class="button wine" id="firstWish">Добавить желание</button>');$('#firstWish').onclick=()=>simpleForm('wish');return}const chosen=list[Math.floor(Math.random()*list.length)];showRecord(chosen);$('#dialogContent').classList.add('wish-paper');setTimeout(()=>$('#dialogContent').classList.remove('wish-paper'),900)},reduce?0:650)};
const ideaSets={questions:{title:'Вопросы о нас',list:questions},dates:{title:'Идеи свиданий',list:dateIdeas},food:{title:'Вкусные открытия',list:foodIdeas},surprise:{title:'Тёплый сюрприз',list:surpriseIdeas}};
function openIdea(key,last=-1,revealed=false){
 const set=ideaSets[key],custom=records('idea').filter(e=>e.data.category===key).map(e=>e.data.title),list=[...set.list,...custom];
 let index=Math.floor(Math.random()*list.length);if(index===last)index=(index+1)%list.length;
 const label={questions:'Вопросы о нас',dates:'Идеи свиданий',food:'Вкусные открытия',surprise:'Тёплый сюрприз'}[key];
 openPaper((revealed?'':'<h2 class="idea-dialog-title">Встряхни наш шар</h2>')+'<button class="idea-active-globe" id="shakeIdea" data-kind="'+key+'" aria-label="Встряхнуть шар"><span class="mini-globe"></span><span class="globe-snow"></span></button>'+(revealed?'<div class="wish-paper"><p class="handwritten">'+esc(list[index])+'</p></div>':'<p class="idea-invitation">Коснись шара — выберем приключение для нашего сегодняшнего вечера.</p>')+'<div class="dialog-actions"><button class="button wine" id="nextIdea">'+(revealed?'Встряхнуть ещё':'Достать подсказку')+'</button>'+(revealed?'<button class="text-link" id="ideaToPlan">В наши планы</button>':'')+'<button class="text-link" id="customIdea">Добавить идею</button></div>');
 const roll=()=>{clearTimeout(paperRevealTimer);shake($('#shakeIdea'));paperRevealTimer=setTimeout(()=>openIdea(key,revealed?index:last,true),reduce?0:600)};
 $('#shakeIdea').onclick=roll;$('#nextIdea').onclick=roll;
 if($('#ideaToPlan'))$('#ideaToPlan').onclick=()=>simpleForm('goal',{title:list[index],status:'planned'});
 $('#customIdea').onclick=()=>simpleForm('idea',{category:key});
}
$$('[data-idea]').forEach(b=>b.onclick=()=>openIdea(b.dataset.idea));
const memoryGift=createGiftAnimation({button:$('#openMemories'),reduce});
$('#openMemories').onclick=()=>{const open=$('#openMemories').classList.toggle('open');$('#openMemories').setAttribute('aria-expanded',String(open));memoryGift.setOpen(open);$('#memoryPreview').classList.toggle('flying',open&&records('memory').length>0)};
$('#browseMemories').onclick=()=>listRecords(records('memory'),'Наша коробка воспоминаний','memory');
$('#familyGlobe').onclick=()=>{shake($('#familyGlobe'));$('#familyGlobe').classList.add('lit');$('#familyCaption').classList.add('fixed-copy');$('#familyCaption').innerHTML='<span class="copy-line">Пусть наш дом всегда</span> <span class="copy-line">наполняют тепло, уют, любовь,</span> <span class="copy-line">нежность, радость, искренние улыбки,</span> <span class="copy-line">долгие объятия, счастье.</span>';setTimeout(()=>{$('#familyGlobe').classList.add('key-out');$('#takeKey').hidden=false},reduce?0:1800)};
$('#takeKey').onclick=()=>action(async()=>{const old=records('setting').find(e=>e.author===me?.role&&e.data.name==='gold-key');await put('setting',{name:'gold-key',value:true},'shared',old);$('#nextChapter').hidden=false;$('#takeKey').hidden=true;toast('Золотой ключ — теперь часть нашей истории')});
$('#addMainGoal').onclick=()=>simpleForm('goal',{main:true,status:'planned'});
$('#addRule').onclick=()=>simpleForm('rule');
$('#addSummer').onclick=()=>simpleForm('goal',{summer:true,month:5,status:'planned'});
$('#addDate').onclick=()=>calendar.edit();
$('#allPlans').onclick=()=>listRecords(records('goal'),'Наши планы на год','goal');
$('#addWish').onclick=()=>simpleForm('wish');
$('#allWishes').onclick=()=>listRecords(records('wish'),'Все наши желания','wish');
$('#addMemory').onclick=()=>simpleForm('memory');

$$('[data-diary]').forEach(b=>b.onclick=()=>{if(allowed())openDiary(b.dataset.diary)});
$('#ruleIdeas').innerHTML=ruleIdeas.map((t,i)=>'<button data-rule-idea="'+i+'">'+promptCopy(t)+'</button>').join('');
$$('[data-rule-idea]').forEach(b=>b.onclick=()=>simpleForm('rule',{title:ruleIdeas[b.dataset.ruleIdea]}));
const navigation=[['beginning','С нового листа'],['workshop','Наша ёлка'],['diaries','Наши дневники'],['agreements','Договорённости'],['ourYear','Наш 2027'],['summer','Закладка в лето'],['dates','Важные даты'],['ideas','Чем займёмся'],['wishes','Наши желания'],['memories','Воспоминания'],['capsules','Письма в будущее'],['family','Наш дом']];
$('#chapterMenu').innerHTML=navigation.map(([id,t])=>'<a href="#'+id+'">'+t+'</a>').join('');
$('#menuButton').onclick=()=>{const open=$('#chapterMenu').hidden;$('#chapterMenu').hidden=!open;$('#menuButton').setAttribute('aria-expanded',String(open))};
$$('#chapterMenu a').forEach(a=>a.onclick=()=>{$('#chapterMenu').hidden=true;$('#menuButton').setAttribute('aria-expanded','false')});
function partnerLink(){
 openPaper('<h2>Личная ссылка для Ромы</h2><p>Рома откроет приглашение под своим аккаунтом. После первого входа его записи будут сохраняться от его имени на любом устройстве.</p><p>При создании записи каждый выбирает: «Только я» или «Мы оба». Доступ к самому сайту для аккаунта Ромы нужно открыть отдельно.</p><button class="button wine" id="makePartnerLink">Создать личную ссылку</button><p class="status" id="partnerLinkResult"></p>');
 $('#makePartnerLink').onclick=()=>action(async()=>{const out=await request('/api/invite',{method:'POST',body:'{}'});$('#partnerLinkResult').innerHTML='<label class="field"><span>Одноразовое приглашение · действует 7 дней</span><input class="plain-input" aria-label="Личная ссылка для Ромы" readonly value="'+esc(out.url)+'"></label>';$('#makePartnerLink').hidden=true});
}
async function account(){
 if(!me?.role){openPaper('<h2>Наше пространство</h2><p>Войди, чтобы сохранять записи и видеть то, чем мы делимся.</p><a class="button wine" href="/signin-with-chatgpt?return_to=%2Fnew-year%2F" target="_top">Войти</a>');return}
 openPaper('<h2>'+me.name+'</h2><p>Личные записи видны только тебе. Общие — вам обоим.</p>'+(me.role==='anya'?'<div class="dialog-actions"><button class="button wine" id="invitePartner">Приглашение для Ромы</button><button class="button" id="activateMail">Подключить уведомления на почту</button><button class="text-link" id="retryMail">Повторить отправку уведомлений</button></div><p id="invitation" class="status"></p><p id="mailSetup" class="status"></p>':'')+'<a class="text-link" href="/signout-with-chatgpt?return_to=%2Fnew-year%2F" target="_top">Выйти</a>');
 if($('#invitePartner'))$('#invitePartner').onclick=()=>action(async()=>{const out=await request('/api/invite',{method:'POST',body:'{}'});$('#invitation').innerHTML='Личная ссылка действует семь дней.<br><input class="plain-input" aria-label="Приглашение" readonly value="'+esc(out.url)+'"><br>Доступ к самому сайту открывается отдельно.'});
 if($('#activateMail'))$('#activateMail').onclick=()=>action(async()=>{$('#mailSetup').textContent='Подключаю…';const out=await request('/api/mail-activate',{method:'POST',body:'{}'});$('#mailSetup').textContent=['sent','accepted'].includes(out.mailState)?'Проверочное уведомление передано для отправки на anna611552@gmail.com. Проверь почту.':'Проверь anna611552@gmail.com: для первой отправки нужно подтвердить адрес в письме FormSubmit. Ответы на сайте сохраняются независимо от почты.'});
 if($('#retryMail'))$('#retryMail').onclick=()=>action(async()=>{const out=await request('/api/mail-retry',{method:'POST',body:'{}'});$('#mailSetup').textContent='Передано для отправки: '+out.accepted});
}
$('#accountButton').onclick=account;
async function init(){
 try{me=await request('/api/me');const invite=new URL(location.href).searchParams.get('invite');if(invite&&!me.role){await request('/api/join',{method:'POST',body:JSON.stringify({token:invite})});history.replaceState(null,'',location.pathname);me=await request('/api/me')}$('#accountButton').textContent=me.role?me.name:'Войти';if(me.role)await refresh();else render()}catch(e){render();$('#accountButton').textContent='Войти';if(e.status!==401)toast('Не удалось загрузить записи. Попробуй обновить страницу.')}
 countdownTick();setInterval(countdownTick,1000);setInterval(()=>{if(!dialog.open&&!$('#treeDialog').open&&document.visibilityState==='visible')refresh().catch(()=>{})},20000);
}
function initSnow(){
 const c=$('#snow'),ctx=c.getContext('2d');let w,h,flakes=[];
 const resize=()=>{w=innerWidth;h=innerHeight;c.width=w;c.height=h;flakes=Array.from({length:w<700?35:70},()=>({x:Math.random()*w,y:Math.random()*h,r:.6+Math.random()*1.5,s:.2+Math.random()*.55,a:.2+Math.random()*.6}))};resize();addEventListener('resize',resize);
 function frame(){ctx.clearRect(0,0,w,h);for(const f of flakes){f.y+=f.s;f.x+=Math.sin(f.y/100)*.12;if(f.y>h){f.y=-5;f.x=Math.random()*w}ctx.fillStyle='rgba(255,255,255,'+f.a+')';ctx.shadowColor='#fff';ctx.shadowBlur=5;ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fill()}if(!reduce)requestAnimationFrame(frame)}if(!reduce)frame();
}
function initSparks(){initSparklerScene({canvas:$('#sparkCanvas'),buttons:$$('.sparkler'),toggle:$('#eternalSparks'),message:$('#sparkMessage'),reduce})}
function initWinterMotion(){
 const surface=embedded?root.host:document.body,chapter=embedded?$('.chapter-two'):document.body;
 function moveSnow(){const r=surface.getBoundingClientRect(),travel=Math.max(1,r.height-innerHeight),progress=Math.max(0,Math.min(1,-r.top/travel));chapter.style.setProperty('--snow-shift',(-progress*innerHeight*1.2)+'px')}
 let pending=false;addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(()=>{moveSnow();pending=false})}},{passive:true});addEventListener('resize',moveSnow);moveSnow();
 const ribbon=$('#tyingRibbon');let ribbonAnimation=0;
 const showFrame=i=>ribbon.style.backgroundPosition=((i%4)*100/3)+'% '+(Math.floor(i/4)*100/3)+'%';
 function tie(){cancelAnimationFrame(ribbonAnimation);ribbon.parentElement.classList.remove('is-tied','is-tying');void ribbon.offsetWidth;ribbon.parentElement.classList.add('is-tying');if(reduce){showFrame(15);return}const start=performance.now();function frame(now){const i=Math.min(15,Math.floor((now-start)/180));showFrame(i);if(i<15)ribbonAnimation=requestAnimationFrame(frame);else ribbon.parentElement.classList.add('is-tied')}ribbonAnimation=requestAnimationFrame(frame)}
 showFrame(reduce?15:0);ribbon.onclick=tie;
 if(!reduce){const watcher=new IntersectionObserver(items=>{if(items.some(i=>i.isIntersecting)){tie();watcher.disconnect()}},{threshold:.4});watcher.observe(ribbon)}

}
const bell=$('#winterBell');bell.volume=.22;
function playBell(){bell.currentTime=0;bell.play().catch(()=>{})}
initPullScroll(root,{playBell,reduce});
$$('.hanging-bell').forEach((button,i)=>button.onclick=()=>{button.classList.remove('ringing');void button.offsetWidth;button.classList.add('ringing');const sound=bell.cloneNode();sound.volume=.24;sound.playbackRate=i?1.12:.96;sound.play().catch(()=>{});setTimeout(()=>button.classList.remove('ringing'),2500)});
const observer=new IntersectionObserver(items=>items.forEach(i=>{if(i.isIntersecting){i.target.classList.add('visible');observer.unobserve(i.target)}}),{threshold:.08});
$$('.scene').forEach(s=>{s.classList.add('reveal');observer.observe(s)});
if(embedded){
 $$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const target=$(a.getAttribute('href'));if(target){e.preventDefault();target.scrollIntoView({behavior:reduce?'instant':'smooth',block:'start'})}}));
 $$('a').filter(a=>['/','../'].includes(a.getAttribute('href'))).forEach(a=>a.addEventListener('click',e=>{e.preventDefault();document.querySelector('#home')?.scrollIntoView({behavior:reduce?'instant':'smooth'})}));
 const visibility=new IntersectionObserver(items=>items.forEach(i=>{root.querySelector('.chapter-two')?.classList.toggle('chapter-active',i.isIntersecting)}));visibility.observe(root.host);
}
initSnow();initSparks();initWinterMotion();initDiaryCandle(root);initHopeCharm(root);return init();
}
if(document.body.hasAttribute('data-standalone-year')){
 const main=document.querySelector('main');if(main)main.style.visibility='hidden';
 const {waitForAssets}=await import('../asset-readiness.js?v=1');
 await waitForAssets(document,'Готовим новую главу');await initChapter(document);
 await waitForAssets(document,'Дорисовываем наши страницы');if(main)main.style.visibility='';
}
