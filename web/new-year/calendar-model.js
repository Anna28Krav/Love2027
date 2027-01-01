export const calendarMarks=[['heart','♡','Сердечко'],['star','☆','Звезда'],['circle','○','Кружок'],['cross','×','Крестик'],['check','✓','Галочка'],['flower','✿','Цветок'],['moon','☾','Месяц'],['diamond','◇','Ромб'],['infinity','∞','Бесконечность']];
export const calendarColors=['#852c49','#6088a0','#b18b45','#548374','#9b73a0','#d77a93','#525964','#539ca1','#ca895d'];
export function calendarEvents(entries=[],year=2027){
 const fixed=[['01-24','Годовщина наших отношений','heart','relationship-anniversary'],['01-28','День рождения Ани','flower','known-0'],['03-15','Годовщина нашей свадьбы','infinity','known-1'],['12-10','День рождения Ромы','star','known-2']].map(([date,title,mark,baseKey])=>({baseKey,date:year+'-'+date,title,mark,color:'#852c49',fixed:true}));
 const own=entries.filter(e=>e.kind==='event'&&!e.data.archived&&/^\d{4}-\d{2}-\d{2}$/.test(e.data.date||'')).map(e=>({...e.data,id:e.id,entry:e}));
 return [...fixed.filter(f=>!own.some(e=>e.baseKey===f.baseKey&&e.date.startsWith(String(year)))),...own].sort((a,b)=>a.date.localeCompare(b.date));
}
export function eventsOnDay(entries,date){return entries.filter(e=>e.date===date)}
export function markGlyph(mark){return (calendarMarks.find(m=>m[0]===mark)||calendarMarks[0])[1]}
export function markColor(color){return calendarColors.includes(color)?color:calendarColors[0]}
