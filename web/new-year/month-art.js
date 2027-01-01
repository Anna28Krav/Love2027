let sceneId=0;
export function monthScene(index,className=''){
 const row=Math.floor(index/4),x=index%4*384+7,y=row*1024/3+8,h=row===1?300:1024/3-16,id='month-art-crop-'+(++sceneId);
 return '<svg class="month-scene-art '+className+'" viewBox="'+x+' '+y+' 370 '+h+'" aria-hidden="true"><defs><clipPath id="'+id+'"><rect x="'+x+'" y="'+y+'" width="370" height="'+h+'"/></clipPath></defs><image clip-path="url(#'+id+')" href="../assets/year/month-scenes.webp" width="1536" height="1024"/></svg>';
}
