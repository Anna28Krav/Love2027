const starterPages={keep:'Хочу сохранить',change:'Хочу изменить',answers:'Что для меня важно'};
const marker='journal-starter-pages-v1';

// One-time setup of the six starter pages requested by the couple. Later
// visibility changes are left to each author; other personal notes are untouched.
export async function ensureJournalDefaults(env){
 if(await env.DB.prepare('SELECT * FROM entries WHERE id=?').bind(marker).first())return;
 const rows=(await env.DB.prepare('SELECT * FROM entries ORDER BY updated_at DESC').all()).results;
 const stamp=new Date().toISOString(),statements=[];
 for(const role of ['anya','roma'])for(const [template,title] of Object.entries(starterPages)){
  const existing=rows.find(e=>e.kind==='note'&&e.author===role&&JSON.parse(e.data).template===template);
  if(existing){
   const data={...JSON.parse(existing.data),starter:true,draft:false};
   statements.push(env.DB.prepare('UPDATE entries SET data=?,visibility=?,version=version+1,updated_at=? WHERE id=? AND version=?').bind(JSON.stringify(data),'shared',stamp,existing.id,existing.version));
  }else{
   const data={title,template,starter:true,text:'',fields:{},files:[],layers:[],pageTheme:'classic',draft:false};
   statements.push(env.DB.prepare('INSERT OR IGNORE INTO entries(id,kind,author,visibility,data,updated_at) VALUES(?,?,?,?,?,?)').bind('diary-'+role+'-'+template,'note',role,'shared',JSON.stringify(data),stamp));
  }
 }
 statements.push(env.DB.prepare('INSERT OR IGNORE INTO entries(id,kind,author,visibility,data,updated_at) VALUES(?,?,?,?,?,?)').bind(marker,'setting','anya','private',JSON.stringify({name:marker}),stamp));
 await env.DB.batch(statements);
}
