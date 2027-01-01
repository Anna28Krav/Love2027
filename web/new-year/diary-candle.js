export function initDiaryCandle(root=document){
 const button=root.querySelector('#diaryCandle'),scene=root.querySelector('#diaries');
 if(!button||!scene)return;
 const audio=new Audio(new URL('../assets/year/candle-crackle.mp3',import.meta.url).href);
 audio.loop=true;audio.volume=.42;audio.preload='none';
 let active=false,revision=0,fade;
 function paint(on){active=on;scene.classList.toggle('candle-lit',on);button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-label',on?'Выключить тёплый свет свечи и потрескивание огня':'Включить тёплый свет свечи и потрескивание огня')}
 function stop(){revision++;clearInterval(fade);paint(false);const start=audio.volume;let step=0;fade=setInterval(()=>{audio.volume=start*(1-++step/12);if(step===12){clearInterval(fade);audio.pause()}},35)}
 button.addEventListener('click',async()=>{
  if(active){stop();return}
  clearInterval(fade);const id=++revision;paint(true);audio.volume=.42;
  try{await audio.play();if(id!==revision)audio.pause()}catch{if(id===revision){paint(false);button.setAttribute('aria-label','Не удалось включить звук. Коснись свечи ещё раз')}}
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)stop()});
 new IntersectionObserver(items=>{if(!items[0].isIntersecting&&active)stop()},{threshold:0}).observe(scene);
}
