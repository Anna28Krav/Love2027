const DURATION=16;
export function advanceBurn(state,seconds,eternal=false,duration=DURATION){
 const next={...state};
 if(next.phase==='burning'&&!eternal){next.progress=Math.min(1,next.progress+Math.max(0,seconds)/duration);if(next.progress>=1){next.phase='cooling';next.cooling=0}}
 else if(next.phase==='cooling'){next.cooling+=Math.max(0,seconds);if(next.cooling>=1.8)next.phase='done'}
 return next;
}
export function initSparklerScene({canvas,buttons,toggle,message,reduce=false}){
 const ctx=canvas.getContext('2d'),stage=canvas.parentElement;
 let reducedEnd=0;
 let state={phase:'idle',progress:0,cooling:0},eternal=false,particles=[],smoke=[],previous=0,emission=0,w=0,h=0,dpr=1,visible=false;
 const warm='Пусть впереди у нас\nбудет больше тёплых мгновений\nмой любимый';
 const finished='Огоньки догорели. А я очень надеюсь\nчто наше нежное семейное тепло останется навсегда мой любимый.';
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function paintState(){stage.dataset.burnState=state.phase;stage.style.setProperty('--burn-progress',state.progress);message.classList.toggle('is-burning',state.phase==='burning');message.classList.toggle('is-finished',state.phase==='done');toggle.setAttribute('aria-pressed',String(eternal));}
 function reducedFinish(){clearTimeout(reducedEnd);if(reduce&&!eternal&&state.phase==='burning')reducedEnd=setTimeout(()=>{state={phase:'done',progress:1,cooling:2};message.textContent=finished;paintState();draw(0)},(1-state.progress)*DURATION*1000)}
 function ignite(){state={phase:'burning',progress:0,cooling:0};particles=[];smoke=[];message.textContent=warm;paintState();if(reduce){draw(0);reducedFinish()}}
 buttons.forEach(button=>button.onclick=ignite);
 toggle.onclick=()=>{eternal=!eternal;if(eternal&&state.phase!=='burning')ignite();toggle.textContent=eternal?'Оставить огням время догореть':'Пусть наш огонь не гаснет никогда';paintState();if(reduce){draw(0);reducedFinish()}};
 function resize(){const r=canvas.getBoundingClientRect();w=r.width;h=r.height;dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);draw(0)}
 const rods=()=>[{a:{x:w*.25,y:42},b:{x:w*.43,y:h-27}},{a:{x:w*.75,y:42},b:{x:w*.57,y:h-27}}];
 const point=(rod,t)=>({x:rod.a.x+(rod.b.x-rod.a.x)*t,y:rod.a.y+(rod.b.y-rod.a.y)*t});
 function line(a,b,color,width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}
 function drawRod(rod,index){
  const powderEnd=point(rod,.76),tip=point(rod,state.progress*.76),burnt=state.phase!=='idle'&&state.progress>0;
  line(rod.a,rod.b,'#c2beb5',3.2);line({x:rod.a.x+.8,y:rod.a.y},{x:rod.b.x+.8,y:rod.b.y},'#727674',1);
  line(rod.a,powderEnd,'#77766b',6.2);line({x:rod.a.x-1,y:rod.a.y},{x:powderEnd.x-1,y:powderEnd.y},'#bcb8a7',1.4);
  if(burnt){line(rod.a,tip,'#282824',6);line({x:rod.a.x+1,y:rod.a.y},{x:tip.x+1,y:tip.y},'#49453a',2.2)}
  // Fixed small grains make the coating look uneven without visual flicker.
  for(let n=0;n<84;n++){const t=n/110,p=point(rod,t),dark=burnt&&t<state.progress*.76;ctx.fillStyle=dark?(n%3?'#555047':'#171916'):(n%3?'#b3ae98':'#56594f');ctx.globalAlpha=.45;ctx.fillRect(p.x+Math.sin(n*2.2+index)*2-1,p.y,1+(n%2),1.2)}ctx.globalAlpha=1;
  const heat=state.phase==='burning'?1:state.phase==='cooling'?Math.max(0,1-state.cooling/1.8):0;
  if(heat){const radius=20+Math.sin(performance.now()/70+index)*2;const glow=ctx.createRadialGradient(tip.x,tip.y,0,tip.x,tip.y,radius);glow.addColorStop(0,'rgba(255,245,209,'+heat+')');glow.addColorStop(.13,'rgba(255,228,143,'+heat*.95+')');glow.addColorStop(.4,'rgba(246,174,45,'+heat*.38+')');glow.addColorStop(1,'rgba(247,169,38,0)');ctx.fillStyle=glow;ctx.beginPath();ctx.arc(tip.x,tip.y,radius,0,Math.PI*2);ctx.fill();line({x:tip.x-1.5,y:tip.y-3}, {x:tip.x+1.5,y:tip.y+3},'rgba(255,247,218,'+heat+')',5);line({x:tip.x-2,y:tip.y-2},{x:tip.x+2,y:tip.y+2},'rgba(201,90,15,'+heat+')',1.2)}
  return tip;
 }
 function emit(tip){
  const angle=Math.random()*Math.PI*2,speed=95+Math.random()*300,life=.22+Math.random()*.65;
  particles.push({x:tip.x,y:tip.y,oldX:tip.x,oldY:tip.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-20,life,age:0,forked:false,size:Math.random()*.9+.45});
 }
 function draw(dt){
  if(!w||!h)return;ctx.clearRect(0,0,w,h);const heads=rods().map(drawRod);
  if(state.phase==='burning'&&!reduce){emission+=dt*220;const count=Math.min(10,Math.floor(emission));emission-=count;for(const head of heads)for(let i=0;i<count;i++)emit(head);if(Math.random()<.25)for(const head of heads)smoke.push({x:head.x,y:head.y,age:0,life:1.3+Math.random(),drift:Math.random()*16-8})}
  for(const puff of smoke){puff.age+=dt;puff.y-=dt*28;puff.x+=Math.sin(puff.age*4)*dt*10+puff.drift*dt;const alpha=Math.max(0,1-puff.age/puff.life)*.055;ctx.strokeStyle='rgba(83,85,85,'+alpha+')';ctx.lineWidth=4+puff.age*6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(puff.x,puff.y+10);ctx.quadraticCurveTo(puff.x+Math.sin(puff.age*3)*12,puff.y-8,puff.x+5,puff.y-25);ctx.stroke()}
  smoke=smoke.filter(p=>p.age<p.life);
  const forks=[];
  for(const p of particles){
   p.oldX=p.x;p.oldY=p.y;p.age+=dt;p.vx*=Math.pow(.985,dt*60);p.vy+=150*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
   const alpha=clamp(1-p.age/p.life,0,1),tail=Math.min(.025,dt*1.3);ctx.shadowColor='rgba(255,184,55,'+alpha+')';ctx.shadowBlur=4;
   line({x:p.x-p.vx*tail,y:p.y-p.vy*tail},{x:p.x,y:p.y},'rgba(195,121,21,'+alpha*.9+')',p.size+1.3);
   ctx.shadowBlur=0;line({x:p.x-p.vx*tail*.7,y:p.y-p.vy*tail*.7},{x:p.x,y:p.y},'rgba(255,232,157,'+alpha+')',p.size);
   if(p.age<.12){ctx.fillStyle='rgba(255,251,231,'+alpha+')';ctx.beginPath();ctx.arc(p.x,p.y,p.size*.9,0,Math.PI*2);ctx.fill()}
   if(!p.forked&&p.age>.12&&p.life>.6&&Math.random()<.07){p.forked=true;for(let i=0;i<2;i++){const a=Math.random()*Math.PI*2;forks.push({...p,vx:p.vx*.35+Math.cos(a)*60,vy:p.vy*.35+Math.sin(a)*60,life:.15+Math.random()*.13,age:0,forked:true,size:.4})}}
  }
  particles=particles.filter(p=>p.age<p.life&&p.y<h+30).concat(forks).slice(-700);ctx.shadowBlur=0;
 }
 function frame(time){const dt=previous?Math.min(.05,(time-previous)/1000):0;previous=time;const phase=state.phase;state=advanceBurn(state,dt,eternal);if(phase!==state.phase){if(state.phase==='done'){message.textContent=finished;particles=[];smoke=[];}paintState()}if(visible)draw(dt);requestAnimationFrame(frame)}
 const watch=new IntersectionObserver(items=>{visible=items.some(item=>item.isIntersecting);if(visible)draw(0)},{rootMargin:'100px'});watch.observe(stage);
 new ResizeObserver(resize).observe(stage);resize();paintState();
 if(!reduce)requestAnimationFrame(frame);
}
