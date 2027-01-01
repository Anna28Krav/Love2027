import {monthScene} from './month-art.js';
import {cabinetCell,monthProfiles} from './month-model.js';
export function cabinetDoors(goals=[],opened=new Set()){
 return monthProfiles.map((p,i)=>{const r=cabinetCell(i),isOpen=opened.has(i);
 const leaf=(side,x)=>'<button type="button" class="cabinet-leaf leaf-'+side+'" data-cabinet-leaf="'+i+'" aria-label="Закрыть '+p.name.toLowerCase()+' — '+(side==='left'?'левая':'правая')+' дверца" '+(isOpen?'':'disabled aria-hidden="true" tabindex="-1"')+'><svg viewBox="'+x+' '+r.y+' '+r.w/2+' '+r.h+'" preserveAspectRatio="none" aria-hidden="true"><image href="../assets/year/year-cabinet.webp" width="1122" height="1402"/></svg></button>';
 return '<div class="month-door '+(isOpen?'is-open':'')+'" data-cabinet-cell="'+i+'" style="left:'+r.x/1122*100+'%;top:'+r.y/1402*100+'%;width:'+r.w/1122*100+'%;height:'+r.h/1402*100+'%;--month-accent:'+p.accent+'"><button type="button" class="cabinet-object" data-open-month="'+i+'" aria-label="Открыть страницу: '+p.name+'" '+(!isOpen?'inert':'')+'>'+monthScene(i,'interior-scene')+'</button>'+leaf('left',r.x)+leaf('right',r.x+r.w/2)+'<button type="button" class="cabinet-toggle" data-cabinet-toggle="'+i+'" aria-expanded="'+isOpen+'" aria-label="'+p.name+' — '+(isOpen?'закрыть':'открыть')+' дверцы"><span class="cabinet-month-name">'+p.name+'</span></button></div>';
 }).join('');
}
