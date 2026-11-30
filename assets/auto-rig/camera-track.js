import {gsap} from 'gsap';
export const shot={close:0,depth:0,stage:'navigation'};
const timeline=gsap.timeline({paused:true}).addLabel('approach',0).to(shot,{close:.27,depth:.28,duration:4.2,ease:'power2.inOut'}).addLabel('presentation').to(shot,{close:1,depth:1,duration:5.6,ease:'power2.inOut'}).addLabel('wait');
export function sampleCamera(seconds,reduced=false){timeline.time(reduced?timeline.duration():Math.max(0,Math.min(timeline.duration(),seconds)),true);shot.stage=shot.close===0?'navigation':shot.close<.999?'approach':'waiting';return shot}
export const cameraTimeline=timeline;
