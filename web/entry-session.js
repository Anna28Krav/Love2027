// A page is issued by the server only after the date determines its owner.
// Reauthentication happens at the entry screen, never inside a diary or answer form.
(()=>{
 const expected=document.querySelector('meta[name="entry-role"]')?.content;
 if(!expected||!['anya','roma'].includes(expected)){location.replace('/');return}
 if(location.pathname==='/api/story')history.replaceState(null,'','/');
 const original=window.fetch.bind(window);
 window.fetch=async(input,init)=>{
  const url=new URL(typeof input==='string'||input instanceof URL?String(input):input.url,location.href);
  const internal=url.origin===location.origin&&url.pathname.startsWith('/api/');
  let options=init;
  if(internal){options={...init,headers:new Headers(init?.headers||input?.headers)};options.headers.set('X-Expected-Role',expected);options.credentials='same-origin'}
  const response=await original(input,options);
  if(internal&&response.status===401){location.replace('/');return new Promise(()=>{})}
  return response;
 };
 addEventListener('pageshow',event=>{if(event.persisted)location.replace('/')});
})();
