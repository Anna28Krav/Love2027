export function initHopeCharm(root=document){
 const button=root.querySelector('#hopeCharm'),pendant=button?.querySelector('.hope-pendant');
 if(!pendant)return;
 let motion;
 button.addEventListener('click',()=>{
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  motion?.cancel();
  motion=pendant.animate([0,14,-11,8,-5,3,-1,0].map((angle,i)=>({transform:`rotate(${angle}deg)`,offset:i/7})),{duration:2700,easing:'ease-in-out'});
 });
}
