export function connectPointer(face,clock,invalidate){
 const clamp=x=>Math.max(-1,Math.min(1,x));
 const sample=e=>{face.pointer={x:clamp((e.clientX/innerWidth-.5)*2),y:clamp((e.clientY/innerHeight-.43)*2),time:clock()};invalidate()};
 addEventListener('pointermove',sample,{passive:true});addEventListener('pointerdown',sample,{passive:true});
 return()=>{removeEventListener('pointermove',sample);removeEventListener('pointerdown',sample)};
}
