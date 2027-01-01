import {calendarMarks,calendarColors,calendarEvents,eventsOnDay,markGlyph,markColor} from './calendar-model.js';
export function createCalendar({root,getEntries,getMe,put,allowed,openPaper,closePaper,toast}){
 const $=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)],esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const months=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
 let year=2027,month=0,selected='2027-01-24',dateListOpen=false;
 const own=e=>e?.author===getMe()?.role;
 const run=fn=>async()=>{try{await fn()}catch(e){toast(e.message)}};
 const mark=e=>'<span class="date-mark" style="--mark-color:'+markColor(e.color)+'" aria-hidden="true">'+markGlyph(e.mark)+'</span>';
 function render(){
  const all=calendarEvents(getEntries(),year),days=new Date(year,month+1,0).getDate(),offset=(new Date(year,month,1).getDay()+6)%7;
  $('#calendarTitle').textContent=months[month]+' '+year;
  $('#calendarDays').innerHTML='<span></span>'.repeat(offset)+Array.from({length:days},(_,i)=>{const date=year+'-'+String(month+1).padStart(2,'0')+'-'+String(i+1).padStart(2,'0'),matches=eventsOnDay(all,date);return '<button type="button" class="calendar-day '+(date===selected?'selected ':'')+(matches.length?'marked':'')+'" data-day="'+date+'" aria-label="'+esc(i+1+' '+months[month]+(matches.length?' · '+matches.map(e=>e.title).join(', '):''))+'"><span class="day-number">'+(i+1)+'</span>'+(matches.length?mark(matches[0]):'')+(matches.length>1?'<small class="date-extra">+'+(matches.length-1)+'</small>':'')+'</button>'}).join('');
  $$('[data-day]').forEach(b=>b.onclick=()=>{selected=b.dataset.day;render();dayDetails()});
  $('#importantDates').innerHTML='<details class="marked-days" '+(dateListOpen?'open':'')+'><summary>Наши отмеченные дни<span class="list-chevron" aria-hidden="true"></span></summary><div class="date-list">'+all.filter(e=>e.date.startsWith(String(year))).map((e,i)=>'<button type="button" data-date-index="'+i+'">'+mark(e)+'<span><strong>'+esc(e.title||'Наш важный день')+'</strong><small>'+e.date.slice(8)+'.'+e.date.slice(5,7)+'.'+e.date.slice(0,4)+'</small></span></button>').join('')+'</div></details>';
  $('#importantDates details').ontoggle=e=>{if(e.currentTarget.isConnected)dateListOpen=e.currentTarget.open};
  const visible=all.filter(e=>e.date.startsWith(String(year)));$$('[data-date-index]').forEach(b=>b.onclick=()=>{const e=visible[Number(b.dataset.dateIndex)];selected=e.date;month=Number(selected.slice(5,7))-1;render();dayDetails()});
  caption(all);
 }
 function caption(all){const items=eventsOnDay(all,selected);$('#dateCaption').innerHTML='<span>'+selected.slice(8)+'.'+selected.slice(5,7)+'</span>'+(items.length?items.map(e=>'<strong>'+esc(e.title||'Наш важный день')+'</strong>').join(''):'<p>Выберем знак для дня который хочется нам особенно запомнить.</p>')+'<button type="button" class="text-link" id="calendarMarkDay">Отметить этот день</button>';$('#calendarMarkDay').onclick=()=>edit(null,selected)}
 function dayDetails(){
  const items=eventsOnDay(calendarEvents(getEntries(),year),selected);
  openPaper('<div class="calendar-letter"><p class="letter-from">'+selected.split('-').reverse().join('.')+'</p><h2>Наш тёплый день</h2>'+items.map((e,i)=>'<article class="date-detail">'+mark(e)+'<h3>'+esc(e.title||'Наш важный день')+'</h3>'+(e.text?'<p>'+esc(e.text)+'</p>':'')+(own(e.entry)?'<div class="dialog-actions"><button type="button" class="text-link" data-edit-event="'+i+'">Изменить</button><button type="button" class="text-link" data-delete-event="'+i+'">Удалить</button></div>':'')+'</article>').join('')+'<button type="button" class="button wine" id="newDayMark">Добавить свою отметку</button></div>','calendar');
  $('#newDayMark').onclick=()=>edit(null,selected);
  $$('[data-edit-event]').forEach(b=>b.onclick=()=>edit(items[Number(b.dataset.editEvent)].entry));
  $$('[data-delete-event]').forEach(b=>b.onclick=()=>{const e=items[Number(b.dataset.deleteEvent)].entry;openPaper('<h2>Убрать эту отметку?</h2><p>'+esc(e.data.title||'Наш важный день')+'</p><div class="dialog-actions"><button class="button wine" id="confirmDateRemoval">Убрать</button><button class="text-link" id="keepDateMark">Оставить</button></div>','calendar');$('#keepDateMark').onclick=dayDetails;$('#confirmDateRemoval').onclick=run(async()=>{await put('event',{...e.data,archived:true},e.visibility,e);closePaper();toast('Отметка убрана из календаря')})});
 }
 function edit(old=null,date=selected){
  if(!allowed()||old&&!own(old))return;const d=old?.data||{},chosen=d.mark||'heart',color=markColor(d.color);
  openPaper('<div class="calendar-letter"><h2>'+(old?'Этот важный день':'Отметим нашу дату')+'</h2><form id="calendarEventForm"><label class="field"><span>Дата</span><input name="date" type="date" value="'+esc(d.date||date)+'" required></label><label class="field"><span>Название события</span><input name="title" value="'+esc(d.title||'')+'" placeholder="Можно оставить маленькую отметку"></label><fieldset class="mark-picker"><legend>Наш знак</legend>'+calendarMarks.map(([id,glyph,label])=>'<label title="'+label+'"><input type="radio" name="mark" value="'+id+'" '+(id===chosen?'checked':'')+'><span aria-label="'+label+'">'+glyph+'</span></label>').join('')+'</fieldset><fieldset class="color-picker"><legend>Цвет отметки</legend>'+calendarColors.map(c=>'<label style="--swatch:'+c+'"><input type="radio" name="color" value="'+c+'" '+(c===color?'checked':'')+'><span aria-label="Цвет '+c+'"></span></label>').join('')+'</fieldset><label class="field"><span>Что хочется запомнить</span><textarea name="text" placeholder="Наши планы и подробности этого особенного для нас дня">'+esc(d.text||'')+'</textarea></label><div class="dialog-actions"><button class="button wine" type="submit">Сохранить отметку</button><button type="button" class="text-link" id="cancelDateEdit">Отмена</button></div></form></div>','calendar');
  $('#cancelDateEdit').onclick=closePaper;
  $('#calendarEventForm').onsubmit=e=>{e.preventDefault();const form=e.currentTarget,button=form.querySelector('[type=submit]');button.disabled=true;run(async()=>{try{const f=new FormData(form),data={...d,...Object.fromEntries(f),title:String(f.get('title')||'').trim()||'Наш важный день'};await put('event',data,'shared',old);selected=data.date;year=Number(selected.slice(0,4));month=Number(selected.slice(5,7))-1;render();closePaper();toast('Наша дата сохранена')}finally{button.disabled=false}})()};
 }
 $('#prevMonth').onclick=()=>{month--;if(month<0){month=11;year--}render()};$('#nextMonth').onclick=()=>{month++;if(month>11){month=0;year++}render()};
 return {render,edit};
}
