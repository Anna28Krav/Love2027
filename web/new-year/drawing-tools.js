export function brushSettings(tool,width=3,opacity=1){
 const w=Math.max(1,Math.min(24,Number(width)||3)),alpha=Math.max(.05,Math.min(1,Number(opacity)||1));
 const tools={pen:{width:w,alpha,cap:'round',blur:0},fountain:{width:w*1.35,alpha,cap:'round',blur:0},pencil:{width:w*.7,alpha:alpha*.68,cap:'round',blur:.3},marker:{width:w*3,alpha:alpha*.38,cap:'square',blur:0},eraser:{width:w*5,alpha:1,cap:'round',blur:0}};
 return {...(tools[tool]||tools.pen),tool:Object.hasOwn(tools,tool)?tool:'pen'};
}
export function createUndoHistory(initial,limit=20){
 let states=[initial],index=0;
 return {push(state){states=states.slice(0,index+1);states.push(state);if(states.length>limit)states.shift();index=states.length-1;return state},undo(){if(index>0)index--;return states[index]},redo(){if(index<states.length-1)index++;return states[index]},get canUndo(){return index>0},get canRedo(){return index<states.length-1}};
}
