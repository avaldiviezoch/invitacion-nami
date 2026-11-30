import {Invitation} from './invitation.js';
export const STATES=Object.freeze(['LOADING','YACHT_ARRIVAL','CAMERA_APPROACH','NAMI_PRESENTATION','CHEST_OPENING','INVITATION_REVEAL','INVITATION_READING','NAMI_INTERACTIVE']);
export class Experience{
 constructor(face,schedule){this.face=face;this.schedule=schedule;this.invitation=new Invitation();this.state='LOADING';this.history=[this.state];this.revealAge=0;this.activated=false;
 this.hit=document.createElement('button');this.hit.id='nami-hit';this.hit.setAttribute('aria-label','Interactuar con Nami');this.hit.disabled=true;document.getElementById('near-objects').append(this.hit);const hint=document.createElement('span');hint.id='nami-hint';hint.textContent='Toca a Nami';document.body.append(hint);this.hit.onclick=()=>{if(this.state==='NAMI_INTERACTIVE'){face.tap(performance.now());schedule()}};
 this.invitation.onReveal=()=>this.set('INVITATION_REVEAL');this.invitation.onRead=()=>this.set('INVITATION_READING');this.invitation.onClose=()=>{this.set('NAMI_INTERACTIVE');schedule()};this.invitation.reset();
 }
 set(state){if(!STATES.includes(state))throw Error('Estado desconocido');if(this.state!==state){this.state=state;this.history.push(state)}this.hit.disabled=state!=='NAMI_INTERACTIVE';this.hit.style.pointerEvents=this.hit.disabled?'none':'auto'}
 reset(){this.invitation.reset();this.revealAge=0;this.activated=false;this.set('YACHT_ARRIVAL')}
 tick(close,seq,dt,chest){if(this.invitation.revealed)return;
 if(seq.phase==='opening')this.set('CHEST_OPENING');else if(seq.phase==='revealed'){this.revealAge+=dt;if(this.revealAge>.85||matchMedia('(prefers-reduced-motion: reduce)').matches)this.invitation.show(chest.center)}else if(close>=.998)this.set('NAMI_PRESENTATION');else if(close>0)this.set('CAMERA_APPROACH');else this.set('YACHT_ARRIVAL');
 }
 project(map){const ps=[[215,30],[470,30],[470,470],[215,470]].map(p=>map(...p)),xs=ps.map(p=>p.x),ys=ps.map(p=>p.y);Object.assign(this.hit.style,{left:Math.min(...xs)+'px',top:Math.min(...ys)+'px',width:(Math.max(...xs)-Math.min(...xs))+'px',height:(Math.max(...ys)-Math.min(...ys))+'px'})}
}
