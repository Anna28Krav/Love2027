export const journalThemes=[
 {id:'classic',name:'Классический',toy:null,sheet:16},
 {id:'hearts',name:'С сердечками',toy:1,sheet:17},
 {id:'snow',name:'Со снежинками',toy:7,sheet:17},
 {id:'sun',name:'С солнышками',toy:2,sheet:16},
 {id:'moon',name:'Лунный',toy:0,sheet:17},
 {id:'flowers',name:'Незабудки',toy:3,sheet:9},
 {id:'stars',name:'Звёздный',toy:2,sheet:17},
 {id:'sea',name:'Морской',toy:7,sheet:18},
 {id:'forest',name:'Лесной',toy:15,sheet:16}
];
export function pageTheme(id){return journalThemes.find(t=>t.id===id)||journalThemes[0]}
export function clamp(n,min,max){return Math.max(min,Math.min(max,Number(n)||0))}
export function cleanLayer(layer,i=0){return {...layer,id:String(layer.id||'layer-'+i),x:clamp(layer.x??50,4,96),y:clamp(layer.y??30,3,97),w:clamp(layer.w??20,3,150),angle:clamp(layer.angle??0,-180,180)}}
export function resizedLayerWidth(startWidth,dx,dy,pageWidth,angle=0){
 const a=angle*Math.PI/180;
 const pixels=(dx*(Math.cos(a)-Math.sin(a))+dy*(Math.sin(a)+Math.cos(a)))/2;
 return clamp(startWidth+pixels*200/Math.max(1,pageWidth),3,150);
}
export function addPhotoLayers(data,entries){
 const layers=journalLayers(data),used=new Set(layers.map(l=>l.fileId)),decoration=new Set(data.decorationFiles||[]);
 for(const id of data.files||[]){
  if(used.has(id)||decoration.has(id)||!entries.find(e=>e.id===id)?.data.type?.startsWith('image/'))continue;
  layers.push(cleanLayer({id:'photo-'+id,fileId:id,kind:'photo',x:50,y:40,w:48,angle:0}));used.add(id);
 }
 return layers;
}
export function journalLayers(data){
 if(Array.isArray(data.layers))return data.layers.map(cleanLayer);
 return [...(data.stickers||[]).map((toy,i)=>({id:'legacy-'+i,toy,sheet:16,...(data.stickerPositions?.[i]||{x:20+(i%4)*20,y:35+Math.floor(i/4)*15})})),...(data.customStickers||[]).map((fileId,i)=>({id:'custom-'+i,fileId,x:35+(i%3)*20,y:45+i*8}))].map(cleanLayer);
}
export function journalSnapshot(note,values){
 const title=String(values.title||'').trim()||'Новая заметка';
 return {...note.data,...values,title,layers:journalLayers({...note.data,layers:values.layers??note.data.layers}),pageTheme:pageTheme(values.pageTheme??note.data.pageTheme).id};
}
