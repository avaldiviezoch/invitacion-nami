import {gsap} from 'gsap';
export class Sequence{
 constructor(){this.reset()}
 reset(){this.gesture?.kill();this.openingTrack?.kill();this.phase='idle';this.age=0;this.presentation=0;this.opening=0;this.envelope=0;this.joy=0;this.joyBlink=0;this.autoAge=0;this.activationCount=0;
 this.gesture=gsap.timeline({paused:true}).to(this,{presentation:-.025,duration:.25,ease:'power1.in'}).to(this,{presentation:1,duration:2.35,ease:'power2.inOut'});
 this.openingTrack=gsap.timeline({paused:true}).addLabel('anticipation').to(this,{presentation:1,duration:.18,ease:'sine.inOut'}).addLabel('lift').to(this,{opening:1,duration:1.9,ease:'power2.inOut'}).to(this,{joy:1,duration:.65,ease:'sine.inOut'},.35).to(this,{joyBlink:1,duration:.16},1.25).to(this,{joyBlink:0,duration:.3},1.85).to(this,{envelope:1,duration:1.35,ease:'power2.out'},1.45).to(this,{joy:.65,duration:.8},2.1).addLabel('reveal');
 }
 present(){if(this.phase==='idle'){this.phase='presenting';this.age=0}}
 open(){if(this.phase!=='ready')return false;this.phase='opening';this.age=0;this.activationCount++;return true}
 update(dt,close=1){if(this.phase==='idle'&&close>.32)this.present();if(this.phase==='presenting'){this.age+=dt;this.gesture.time(Math.min(this.age,this.gesture.duration()),true);if(this.age>=this.gesture.duration()&&close>=.998){this.presentation=1;this.phase='ready';this.age=0}}
 else if(this.phase==='ready'){this.age+=dt;if(this.age>=1.15)this.open()}
 else if(this.phase==='opening'){this.age+=dt;this.openingTrack.time(Math.min(this.age,this.openingTrack.duration()),true);if(this.age>=this.openingTrack.duration()){this.phase='revealed';this.opening=1;this.envelope=1}}
 }
 staticReady(){this.phase='ready';this.presentation=1;this.opening=0;this.envelope=0;this.joy=0;this.joyBlink=0;this.open();this.finishOpening()}
 finishOpening(){if(this.phase!=='opening')return;this.openingTrack.time(this.openingTrack.duration(),true);this.phase='revealed';this.opening=1;this.envelope=1}
}
