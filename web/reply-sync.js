(()=>{
 const $=s=>document.querySelector(s);let answer=null,busy=false,edited=false,savingSelection=null,pendingYes=false,me=null,restoring=false;
 const invite=new URL(location.href).searchParams.get('invite');
 const draftKey=()=>me?.role?'ar-reply-v2:'+String(me.id||me.role):null;
 function rememberDraft(){const key=draftKey();if(key)try{localStorage.setItem(key,$('#reply').value)}catch{}}
 async function connectIdentity(){
  const response=await fetch('/api/me');me=await response.json();
  if(!response.ok)throw new Error(me.error||'Войди в свой аккаунт, чтобы сохранить ответ');
  if(invite&&!me.role){
   const joined=await fetch('/api/join',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:invite})}),result=await joined.json();
   if(!joined.ok)throw new Error(result.error||'Не удалось принять приглашение');
   me={...me,role:result.role||'roma'};
  }
  if(invite&&me.role==='roma'){const url=new URL(location.href);url.searchParams.delete('invite');history.replaceState(null,'',url.pathname+url.search+url.hash)}
  if(!edited&&draftKey())try{$('#reply').value=localStorage.getItem(draftKey())||''}catch{}
  else if(edited)rememberDraft();
  return me;
 }
 const identityReady=connectIdentity();
 function paintAnswer(value,deliberate=true){
  answer=value;$('#replyArea').hidden=value!=='no';$('#laterNote').hidden=value!=='no';$('#joined').hidden=value!=='yes'||!deliberate;
  $('#yes').setAttribute('aria-pressed',String(value==='yes'));$('#later').setAttribute('aria-pressed',String(value==='no'));
  if(value==='no')document.dispatchEvent(new CustomEvent('close-new-year'));
 }
 function chosen(value){edited=true;paintAnswer(value);$('#replyStatus').hidden=true;if(value==='no')$('#reply').focus({preventScroll:true});else saveAnswer('yes','');}
 $('#reply').addEventListener('input',()=>{edited=true;rememberDraft()});
 $('#yes').addEventListener('click',()=>chosen('yes'));
 $('#later').addEventListener('click',()=>chosen('no'));
 $('#next').onclick=()=>document.dispatchEvent(new CustomEvent('open-new-year',{detail:{scroll:true}}));
 async function restore(){
  if(restoring)return;restoring=true;
  try{
   await identityReady;if(!me?.role)return;
   const response=await fetch('/api/entries');if(!response.ok)return;
   const data=await response.json();
   const own=data.entries.find(e=>e.kind==='reply'&&e.author===me.role);
   if(own&&!edited){paintAnswer(own.data.answer,false);$('#reply').value=own.data.text||'';$('#replyStatus').hidden=answer==='yes';$('#replyStatus').textContent=answer==='yes'?'':'Твой ответ сохранён на нашей странице.';}
  }catch(e){$('#replyStatus').hidden=false;$('#replyStatus').textContent=e.message}
  finally{restoring=false}
 }
 async function saveAnswer(selected=answer,text=$('#reply').value){
  if(busy){if(selected==='yes'&&savingSelection!=='yes')pendingYes=true;return}if(!selected){$('#replyStatus').hidden=false;$('#replyStatus').textContent='Сначала выбери ответ выше.';return}
  busy=true;savingSelection=selected;$('#saveReply').disabled=true;$('#replyStatus').hidden=selected==='yes';$('#replyStatus').textContent=selected==='yes'?'':'Сохраняю…';
  try{
   await identityReady;if(!me?.role)throw new Error('Для сохранения нужен твой вход и личное приглашение');
   const response=await fetch('/api/reply',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({answer:selected,text})}),out=await response.json();
   if(!response.ok)throw new Error(out.error||'Не удалось сохранить');
   $('#replyStatus').hidden=selected==='yes';$('#replyStatus').textContent=selected==='yes'?'':'Твой ответ сохранён на нашей странице.';rememberDraft();
  }catch(e){$('#replyStatus').hidden=false;$('#replyStatus').textContent=e.message+(selected==='yes'?'. Нажми «Да, попробуем» ещё раз, чтобы повторить сохранение.':'. Текст остаётся здесь — можно повторить сохранение.')}
  finally{busy=false;savingSelection=null;$('#saveReply').disabled=false;if(pendingYes){pendingYes=false;if(answer==='yes')saveAnswer('yes','')}}
 }
 $('#saveReply').onclick=()=>saveAnswer();
 restore();
 if(typeof setInterval==='function')setInterval(()=>{if(document.visibilityState==='visible')restore()},15000);
})();
