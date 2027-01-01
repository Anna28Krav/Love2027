export function initPullScroll(root,{playBell,reduce=false}){
 const $=s=>root.querySelector(s),paper=$('#scrollPaper'),viewport=$('#scrollViewport'),handle=$('#openWinterLetter'),object=$('#pullScroll');
 let height=0,drag=null,animation=0,auto=0,ignoreClick=false;
 const full=()=>paper.getBoundingClientRect().height;
 function paint(value){height=Math.max(0,Math.min(full(),value));viewport.style.height=height+'px';handle.setAttribute('aria-expanded',String(height>full()*.9));object.classList.toggle('unrolled',height>20);viewport.inert=height<full()*.8;}
 function animateTo(target){cancelAnimationFrame(animation);if(reduce){paint(target);return}const from=height,start=performance.now();function tick(now){const p=Math.min(1,(now-start)/850);const before=height;paint(from+(target-from)*(1-Math.pow(1-p,3)));if(target===0)window.scrollBy(0,height-before);if(p<1)animation=requestAnimationFrame(tick)}animation=requestAnimationFrame(tick)}
 function autoscroll(){if(!drag)return;const edge=90,speed=drag.y>innerHeight-edge?Math.min(14,(drag.y-innerHeight+edge)/5):drag.y<edge?-Math.min(12,(edge-drag.y)/5):0;if(speed){window.scrollBy(0,speed);paint(drag.height+drag.y-drag.y0+window.scrollY-drag.scroll0)}auto=requestAnimationFrame(autoscroll)}
 handle.addEventListener('pointerdown',e=>{if(e.button!==0)return;cancelAnimationFrame(animation);drag={id:e.pointerId,y0:e.clientY,y:e.clientY,height,scroll0:window.scrollY,moved:false,sounded:false};handle.setPointerCapture(e.pointerId);object.classList.add('pulling');auto=requestAnimationFrame(autoscroll)});
 handle.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;drag.y=e.clientY;const delta=e.clientY-drag.y0+window.scrollY-drag.scroll0;if(Math.abs(delta)>5){drag.moved=true;if(!drag.sounded){playBell();drag.sounded=true}paint(drag.height+delta)}});
 function finish(e){if(!drag||e.pointerId!==drag.id)return;ignoreClick=drag.moved;drag=null;cancelAnimationFrame(auto);object.classList.remove('pulling');setTimeout(()=>ignoreClick=false,100)}
 handle.addEventListener('pointerup',finish);handle.addEventListener('pointercancel',finish);
 handle.onclick=()=>{if(ignoreClick)return;playBell();animateTo(height>full()*.5?0:full())};
 function frameScale(){paper.style.setProperty('--frame-unit',(paper.clientWidth/1136)+'px')}
 const resize=new ResizeObserver(()=>{frameScale();if(handle.getAttribute('aria-expanded')==='true')paint(full())});resize.observe(paper);frameScale();paint(0);
}
