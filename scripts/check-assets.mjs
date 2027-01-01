import {readFile,readdir,stat} from 'node:fs/promises';
import {resolve,dirname,extname} from 'node:path';
import {execFileSync} from 'node:child_process';
const root=resolve('web');
async function walk(path){const out=[];for(const f of await readdir(path,{withFileTypes:true})){const p=resolve(path,f.name);out.push(...f.isDirectory()?await walk(p):[p])}return out}
const files=[...await walk(root),resolve('content/story.html'),resolve('content/new-year.html')],missing=[];let bytes=0;
for(const file of files){
 bytes+=(await stat(file)).size;
 if(file.endsWith('.js'))execFileSync(process.execPath,['--check',file]);
 if(!['.html','.css'].includes(extname(file)))continue;
 const source=await readFile(file,'utf8');
 const refs=[...source.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']|url\(\s*["']?([^"')\s]+)["']?\s*\)/g)].map(m=>m[1]||m[2]);
 for(const ref of refs){
  if(/^(?:[a-z]+:|#|\/api\/|\/signin|\/signout)/i.test(ref))continue;
  const base=file===resolve('content/story.html')?root:file===resolve('content/new-year.html')?resolve(root,'new-year'):dirname(file);
  let target=resolve(ref.startsWith('/')?root:base,ref.replace(/^\//,'' ).split(/[?#]/)[0]);
  if(ref.split(/[?#]/)[0].endsWith('/'))target=resolve(target,'index.html');
  try{await stat(target)}catch{missing.push({file:file.slice(root.length+1),ref})}
 }
}
if(missing.length){console.error(missing);process.exitCode=1}else console.log(`Verified ${files.length} web files, ${(bytes/1024/1024).toFixed(1)} MiB; local references and JavaScript syntax are valid.`);
