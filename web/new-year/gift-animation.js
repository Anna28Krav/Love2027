export function nextGiftPosition(position,target,elapsed,stepDuration=160){
 const distance=target-position;
 return position+Math.sign(distance)*Math.min(Math.abs(distance),Math.max(0,elapsed)/stepDuration);
}
export function createGiftAnimation({button,reduce=false}){
 const frames=[...button.querySelectorAll('[data-gift-frame]')];
 let position=0,target=0,previous=0,raf=null;
 function paint(){const index=Math.round(position);frames.forEach((frame,i)=>frame.classList.toggle('is-current',i===index))}
 function tick(time){const elapsed=previous?time-previous:0;previous=time;position=nextGiftPosition(position,target,elapsed);paint();if(position!==target)raf=requestAnimationFrame(tick);else raf=null}
 function setOpen(opened){
  target=opened?frames.length-1:0;
  if(raf!==null)cancelAnimationFrame(raf);
  if(reduce){position=target;paint();raf=null;return}
  previous=0;raf=requestAnimationFrame(tick);
 }
 paint();return {setOpen};
}
