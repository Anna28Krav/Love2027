export function kyivDateTimeISO(local){
 if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local))throw new Error('Выбери дату и время');
 const stamp=new Date(local+'Z');
 if(!Number.isFinite(stamp.getTime()))throw new Error('Проверь дату');
 const offset=new Intl.DateTimeFormat('en',{timeZone:'Europe/Kyiv',timeZoneName:'shortOffset'}).formatToParts(stamp).find(p=>p.type==='timeZoneName').value;
 const match=offset.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
 return local+(match?match[1]+match[2].padStart(2,'0')+':'+(match[3]||'00'):'+00:00');
}
export function countdownParts(date,time=Date.now()){
 const remaining=Math.floor((new Date(date).getTime()-time)/1000);
 const seconds=Number.isFinite(remaining)?Math.max(0,remaining):0;
 return{reached:seconds===0,values:[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60]};
}
export function paperTitle(kind,title,text,hasFiles){
 const trimmed=String(title||'').trim();
 if(trimmed)return trimmed;
 if(kind==='memory'&&hasFiles)return 'Наше воспоминание';
 if(kind==='wish'&&String(text||'').trim())return String(text).trim().slice(0,80);
 return '';
}
