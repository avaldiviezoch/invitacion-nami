import {Experience} from '../experience.js';
import {armFromAtlas,cut} from './atlas.js';
import {chestGeometry} from './chest-geometry.js';
import '../../vendor/anime25/runtime.js';
import './renderer-storyboard.js';
import {estimateSkeletonFromBounds} from '../../vendor/stretchy/armature-heuristic.js';
import {Sequence} from './state-machine.js';
import {Physics} from './physics.js';
import {Face} from './expressions.js';
import {Chest} from './chest.js';
import {connectPointer} from './interactions.js';
import data from './rig.json';
import '../nami.js';
const files=import.meta.glob(['./part-*.png','./bodice.png','./veil.png','./gown-full.png','./arms-storyboard-atlas.png','./face-refined-atlas.png'],{eager:true,query:'?url',import:'default'});
const $=s=>document.querySelector(s),root=$('#near-objects'),cv=document.createElement('canvas');cv.id='rig-gpu';root.append(cv);
const gl=cv.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true,powerPreference:'low-power'});if(!gl)throw Error('WebGL no disponible');
const renderer=window.RigRenderer.create(gl),physics=new Physics(),face=new Face(),seq=new Sequence();
const grip=document.createElement('canvas');grip.id='grip-fx';root.append(grip);const gripCtx=grip.getContext('2d');let shadow=null;const handBack=document.createElement('canvas');handBack.id='hand-back';root.append(handBack);const handBackCtx=handBack.getContext('2d');
const fx=document.createElement('canvas');fx.id='chest-fx';root.append(fx);const hit=document.createElement('button');hit.id='chest-hit';hit.setAttribute('aria-label','Abrir el cofre');root.append(hit);const chest=new Chest(fx,hit,seq);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');const sourceDraw=window.v03Scene.draw;window.v03Scene.draw=()=>{};
const experience=new Experience(face,schedule);face.onChange=schedule;
const A=data.anchors,layers=[],metrics={ready:false,frames:0,fps:0,cpuMs:0,blinkCount:0,parts:0,vertices:0,targetFPS:60,phase:'loading',headAngle:0,gazeX:0,gazeY:0,breath:0,armDisplacement:0,maskPasses:0};
let wasReduced=false;
let t=0,last=0,handle=0,paused=false,wire=false,fore=null,foreSource=null,frameSum=0,frameN=0,lastMetric=0,targetFPS=(navigator.hardwareConcurrency||8)<=4?30:60,previewOriginal=false;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,f)=>a+(b-a)*f,smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const load=url=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=url});
function mesh(L,image,nx,ny){const n=(nx+1)*(ny+1),base=new Float32Array(n*2),uv=new Float32Array(n*2),indices=new Uint16Array(nx*ny*6);let k=0,q=0;
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){base[k]=L.x+L.w*i/nx;base[k+1]=L.y+L.h*j/ny;uv[k]=i/nx;uv[k+1]=j/ny;k+=2}
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;indices[q++]=a;indices[q++]=b;indices[q++]=c;indices[q++]=b;indices[q++]=d;indices[q++]=c}
 L.base=base;L.cur=new Float32Array(base);L.spr={x:0,v:0};renderer.upload(L,{positions:L.cur,uvs:uv,indices,image});metrics.vertices+=n;return L;
}
function order(L){const ranks={veil:-10,'back hair':-8,bottomwear:-5,topwear:0,neck:3,ears:4,earwear:5,face:6,nose:7,mouth_open:8,mouth_close:9,eyewhite:10,irides:11,eyebrow:12,eyelash:13,eye_close:14,'front hair':15,headwear:16,handwear:17};return L.facePart?8:ranks[L.bn]??L.z}
function armPoint(L,x,y,p){if(!L.arm||p<=0)return{x,y};const [sx,sy0]=L.arm.shoulder,[ex,ey]=L.arm.elbow,[wx,wy]=L.arm.wrist,left=sx<A.neckPivot.cx,g=chestGeometry(seq),contact=left?g.left:g.right,grip=L.arm.grip||[wx,wy+70],handAngle=left?-.06:.08,hs=1,ox=(grip[0]-wx)*hs,oy=(grip[1]-wy)*hs;
 const target={x:contact.x-ox*Math.cos(handAngle)+oy*Math.sin(handAngle),y:contact.y-ox*Math.sin(handAngle)-oy*Math.cos(handAngle)},tx=mix(wx,target.x,p),ty=mix(wy,target.y,p),sy=sy0-(Math.sin(t*1.65)*.5+.5)*2*p;
 const l1=Math.hypot(ex-sx,ey-sy0),l2=Math.hypot(wx-ex,wy-ey),D=[tx-sx,ty-sy,p*(180+seq.opening*20)],length=Math.hypot(...D),dist=clamp(length,Math.abs(l1-l2)+.1,l1+l2-.1),d=D.map(v=>v/length),pole=[mix(ex-sx,left?-65:65,p),mix(ey-sy0,185,p),p*70],dot=pole.reduce((v,x,i)=>v+x*d[i],0),perp=pole.map((v,i)=>v-dot*d[i]),plen=Math.hypot(...perp),along=(l1*l1-l2*l2+dist*dist)/(2*dist),height=Math.sqrt(Math.max(0,l1*l1-along*along)),J=d.map((v,i)=>v*along+perp[i]/plen*height),jx=sx+J[0],jy=sy+J[1];
 const bone=(px,py,cx,cy,rest,angle,scale)=>{const dx=px-cx,dy=py-cy,a=(dx*Math.cos(rest)+dy*Math.sin(rest))*scale,b=-dx*Math.sin(rest)+dy*Math.cos(rest);return{x:a*Math.cos(angle)-b*Math.sin(angle),y:a*Math.sin(angle)+b*Math.cos(angle)}};
 const u=bone(x,y,sx,sy0,Math.atan2(ey-sy0,ex-sx),Math.atan2(jy-sy,jx-sx),Math.hypot(jx-sx,jy-sy)/l1),l=bone(x,y,ex,ey,Math.atan2(wy-ey,wx-ex),Math.atan2(ty-jy,tx-jx),Math.hypot(tx-jx,ty-jy)/l2),blend=smooth((y-ey+55)/110),ru={x:sx+u.x,y:sy+u.y},rl={x:jx+l.x,y:jy+l.y};let out={x:mix(ru.x,rl.x,blend),y:mix(ru.y,rl.y,blend)};
 const hf=smooth((y-wy+18)/32)*Math.max(0,p),hx=(x-wx)*hs,hy=(y-wy)*hs,hand={x:tx+hx*Math.cos(handAngle)-hy*Math.sin(handAngle),y:ty+hx*Math.sin(handAngle)+hy*Math.cos(handAngle)};return{x:mix(out.x,hand.x,hf),y:mix(out.y,hand.y,hf)};
}
function transform(L,x,y,e,secondary){const bn=L.bn,eye=L.side?A['eye'+L.side]:null,eyeOpen=L.side==='L'?e.openL:e.openR;
 if(eye&&L.fade==='eyeOpen'){if(bn==='irides'){x+=e.x*2.8;y+=e.y*1.7}y=eye.closeY+(y-eye.closeY)*(.55+eyeOpen*.45)}
 if(bn==='eyebrow'){const cx=L.x+L.w/2,cy=L.y+L.h/2,sign=cx<A.face.cx?1:-1,angle=sign*e.anger*.22,dx=x-cx,dy=y-cy;x=cx+dx*Math.cos(angle)-dy*Math.sin(angle);y=cy+dx*Math.sin(angle)+dy*Math.cos(angle)+e.anger*2-e.surprise*3.5-e.laugh*1.5}
 if(bn==='irides'&&e.surprise){const cx=eye.icx,cy=eye.icy;x=cx+(x-cx)*(1-e.surprise*.04);y=cy+(y-cy)*(1-e.surprise*.04)}

 if(L.arm){const a=armPoint(L,x,y,seq.presentation);x=a.x;y=a.y}
 const hw=L.arm?.025*(1-seq.presentation):L.group==='head'?1:bn==='neck'?.45:.025,theta=e.head*.07,rx=x-A.neckPivot.cx,ry=y-A.neckPivot.cy;
 x+=hw*(rx*Math.cos(theta)-ry*Math.sin(theta)-rx+e.head*(12+(L.depth-1)*27));y+=hw*(rx*Math.sin(theta)+ry*Math.cos(theta)-ry);
 const breath=Math.sin(t*1.65)*.5+.5;y-=breath*(bn==='topwear'?2.2:1.2)*clamp((1316-y)/700,0,1)*(L.arm?1-seq.presentation:1);if(bn==='topwear')x=A.neckPivot.cx+(x-A.neckPivot.cx)*(1+breath*.003);
 if(bn==='mouth_open'){const cy=A.mouth.cy;x=A.mouth.cx+(x-A.mouth.cx)*(1+seq.joy*.025+e.laugh*.04-e.surprise*.48);y=cy+(y-cy)*(1+seq.joy*.055+e.surprise*.14+e.laugh*.06)}
 if(L.phys||bn==='veil'){const v=clamp((y-(L.y+L.h*.18))/(L.h*.82),0,1);x+=secondary*window.v03Scene.config.wind*Math.pow(v,1.8)*(bn==='veil'?2.7:2.1);y+=Math.abs(secondary)*v*.12}
 if(bn==='bottomwear')x+=Math.sin(t*.78+1.6)*Math.sin(Math.PI*clamp((y-L.y)/L.h,0,1))*1.5;
 return{x,y};
}
function mapping(){const b=window.yachtScene,c=window.v03Scene.state,w=Math.min(innerWidth*.87,690)*b.config.size,h=w*2/3,unit=w*.225/1316*window.v03Scene.config.characterSize,actorX=(window.v03Scene.config.actorX-.5)*w-350*unit,actorY=(window.v03Scene.config.deckY-.91)*h-1316*unit,a=b.state.angle,cos=Math.cos(a),sin=Math.sin(a),r=Math.min(devicePixelRatio||1,1.5);
 const world=(x,y,depth=1)=>({x:(b.state.x+x*cos-y*sin)*c.scale+c.tx+(depth-1)*face.gaze.x*18*(c.close||0),y:(b.state.y+x*sin+y*cos)*c.scale+c.ty});
 return {r,w,h,c,unit,world,actorWorld:world,map:(x,y,depth=1)=>world(actorX+x*unit,actorY+y*unit,depth)};
}
function drawGrip(M,e,visible){const r=M.r,W=Math.round(innerWidth*r),H=Math.round(innerHeight*r);for(const [canvas,ctx]of[[grip,gripCtx],[handBack,handBackCtx]]){if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}ctx.setTransform(r,0,0,r,0,0);ctx.clearRect(0,0,innerWidth,innerHeight)}if(!visible)return;const ctx=gripCtx;
 if(e.blush>.002){const L=layers.find(l=>l.bn==='face');for(const [x,y]of[[270,215],[356,190]]){const v=transform(L,x,y,e,0),p=M.map(v.x,v.y,L.depth),edge=M.map(v.x+16,v.y,L.depth),rad=Math.hypot(edge.x-p.x,edge.y-p.y);ctx.save();ctx.translate(p.x,p.y);ctx.scale(1,.53);const g=ctx.createRadialGradient(0,0,0,0,0,rad);g.addColorStop(0,`rgba(219,111,121,${e.blush*.22})`);g.addColorStop(1,'rgba(219,111,121,0)');ctx.fillStyle=g;ctx.fillRect(-rad,-rad,rad*2,rad*2);ctx.restore()}}
 for(const L of layers.filter(l=>l.arm)){const box=L.handBox,[wx,wy]=L.arm.wrist,joint=armPoint(L,wx,wy,seq.presentation),angle=(L.name==='handwear_2'?-.06:.08)*Math.max(0,seq.presentation),co=Math.cos(angle),si=Math.sin(angle),point=(x,y)=>M.map(joint.x+(x-wx)*co-(y-wy)*si,joint.y+(x-wx)*si+(y-wy)*co,1.08),[a,b,c]=[[box.x,box.y],[box.x+box.w,box.y],[box.x,box.y+box.h]].map(p=>point(...p));
 const paint=target=>{target.transform((b.x-a.x)/box.w,(b.y-a.y)/box.w,(c.x-a.x)/box.h,(c.y-a.y)/box.h,a.x,a.y);target.drawImage(L.handImage,0,0,L.handImage.width,L.handImage.height,0,0,box.w,box.h)};
 handBackCtx.save();paint(handBackCtx);handBackCtx.restore();
 if(L.name==='handwear_2'){const g=chestGeometry(seq),tl=M.map(g.cx-g.w*.55,g.front-3,1.08),tr=M.map(g.cx+g.w*.55,g.front-3,1.08),br=M.map(g.cx+g.w*.55,g.front+45,1.08),bl=M.map(g.cx-g.w*.55,g.front+45,1.08);ctx.save();ctx.beginPath();ctx.moveTo(tl.x,tl.y);ctx.lineTo(tr.x,tr.y);ctx.lineTo(br.x,br.y);ctx.lineTo(bl.x,bl.y);ctx.closePath();ctx.clip();paint(ctx);ctx.restore()}
 }
}
function schedule(){if(!handle&&!document.hidden&&metrics.ready)handle=requestAnimationFrame(render)}
function render(now){handle=0;if(document.hidden||!metrics.ready)return;if(targetFPS===30&&now-last<32&&!paused&&!reduced.matches){schedule();return}if(reduced.matches&&!wasReduced){seq.staticReady();window.yachtScene?.seek(22);setTimeout(schedule,100)}wasReduced=reduced.matches;if(reduced.matches&&seq.phase==='opening')seq.finishOpening();const before=performance.now(),dt=last?Math.min((now-last)/1000,.05):0;last=now;const moving=!paused&&!reduced.matches&&!$('#scene').classList.contains('paused');if(moving){t+=dt;seq.update(dt,window.v03Scene.state.close||0)}
 const e=face.update(t,moving?dt:0,seq,physics);if(!moving&&reduced.matches){e.open=1;e.head=0}
 const M=mapping(),r=M.r,W=Math.round(innerWidth*r),H=Math.round(innerHeight*r);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
 const masks=[],items=[];
 if(!shadow){const tex=document.createElement('canvas');tex.width=256;tex.height=64;const cx=tex.getContext('2d');cx.scale(1,.24);for(const [x,y,rad,alpha]of [[128,130,116,.22],[103,128,36,.34],[151,128,36,.34]]){const g=cx.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,`rgba(25,30,45,${alpha})`);g.addColorStop(1,'rgba(25,30,45,0)');cx.fillStyle=g;cx.fillRect(x-rad,y-rad,rad*2,rad*2)}shadow=mesh({x:70,y:1278,w:560,h:90},tex,1,1)}
 if(!previewOriginal&&window.yachtScene.state.phase!=='waiting'){for(let k=0;k<shadow.base.length;k+=2){const v=M.map(shadow.base[k],shadow.base[k+1]);shadow.cur[k]=v.x*r;shadow.cur[k+1]=v.y*r}renderer.positions(shadow,shadow.cur);items.push({L:shadow,alpha:1,clip:null})}

 if(!previewOriginal&&window.yachtScene.state.phase!=='waiting')for(const L of layers){const sec=moving?physics.secondary(L.z,t,dt,e.head*.4):L.secondary||0;L.secondary=sec;
 for(let k=0;k<L.base.length;k+=2){const v=transform(L,L.base[k],L.base[k+1],e,sec),p=M.map(v.x,v.y,L.arm?1+.08*seq.presentation*smooth((L.base[k+1]-L.arm.elbow[1])/150):L.depth||1);L.cur[k]=p.x*r;L.cur[k+1]=p.y*r}renderer.positions(L,L.cur);
 let alpha=L.opacity??1;const lidOpen=L.side==='L'?e.openL:e.openR;if(L.fade==='eyeOpen')alpha*=smooth((lidOpen-.2)/.6);if(L.fade==='eyeClose')alpha*=1-smooth((lidOpen-.2)/.6);if(L.bn==='mouth_open'||L.bn==='mouth_close')alpha=0;if(L.facePart){const joy=seq.phase==='opening'?seq.joy*.6:0,laugh=Math.max(e.laugh,joy),total=Math.max(1,laugh+e.surprise+e.anger),weights={smile:Math.max(0,1-laugh-e.surprise-e.anger),laugh:laugh/total,surprise:e.surprise/total,pout:e.anger/total};metrics.mouthWeights=weights;alpha=weights[L.facePart]||0;}
 if(L.bn==='eyewhite'&&L.side)masks.push({L,side:L.side});if(alpha>.003)items.push({L,alpha,clip:L.bn==='irides'?L.side:null});}
 const source=window.yachtScene.foregroundTexture;
 if(source&&source.width>300&&!fore){const copy=document.createElement('canvas');copy.width=source.width;copy.height=source.height;const cx=copy.getContext('2d');cx.drawImage(source,0,0);cx.clearRect(0,source.height*.62,source.width,source.height);fore=mesh({x:0,y:0,w:1,h:1},copy,1,1)}
 if(fore&&!previewOriginal&&window.yachtScene.state.phase!=='waiting'){const corners=[[-M.w*.5,-M.h*.91],[M.w*.5,-M.h*.91],[-M.w*.5,M.h*.09],[M.w*.5,M.h*.09]];for(let i=0;i<4;i++){const p=M.actorWorld(...corners[i],1.1);fore.cur[i*2]=p.x*r;fore.cur[i*2+1]=p.y*r}renderer.positions(fore,fore.cur);items.push({L:fore,alpha:1,clip:null})}
 const light=M.map(315,680,1.08);renderer.draw({width:W,height:H,background:[0,0,0,0],masks,items,warm:seq.opening*.8,light:[light.x*r,light.y*r],radius:Math.max(220,innerHeight*.7)*r});
 if(window.yachtScene.state.phase!=='waiting'&&!previewOriginal)chest.draw(M.map,t);else chest.hide()
 drawGrip(M,e,window.yachtScene.state.phase!=='waiting'&&!previewOriginal);experience.project(M.map);experience.tick(window.v03Scene.state.close||0,seq,moving?dt:0,chest);face.interactive=experience.state==='NAMI_INTERACTIVE';metrics.expression=face.expressionState;metrics.experience=experience.state;metrics.frames++;metrics.targetFPS=targetFPS;metrics.phase=seq.phase;metrics.blinkCount=face.count;metrics.headAngle=e.head;metrics.gazeX=e.x;metrics.gazeY=e.y;metrics.breath=Math.sin(t*1.65);metrics.armDisplacement=seq.presentation;metrics.maskPasses=masks.length;frameSum+=performance.now()-before;frameN++;if(now-lastMetric>=1000){metrics.fps=Math.round(frameN*1000/(now-lastMetric));metrics.cpuMs=+(frameSum/frameN).toFixed(2);frameN=0;frameSum=0;lastMetric=now;const s=$('#rig-status');if(s)s.value=`${metrics.parts} piezas · ${metrics.vertices} vértices · ${metrics.fps} FPS · ${metrics.phase}`}
 if(moving)schedule();
}
async function boot(){const [armAtlas,featureAtlas]=await Promise.all([load(files['./arms-storyboard-atlas.png']),load(files['./face-refined-atlas.png'])]);const cw=Math.floor(featureAtlas.width/2),ch=Math.floor(featureAtlas.height/3);await Promise.all([chest.load(),...data.layers.map(async raw=>{const original=await load(files['./'+raw.file]),prepared=raw.arm?armFromAtlas(raw,armAtlas,original):raw,im=raw.fade==='eyeClose'?cut(featureAtlas,[raw.side==='L'?0:cw,ch*2,cw,ch],16):prepared.image||original,L={...prepared,bn:raw.name.replace(/_(l|r)$/,'').replace(/_\d+$/,'')};if(L.fade==='eyeClose'){L.h=9;L.y=A['eye'+L.side].closeY-4.5}const size=window.RigRuntime.meshSize(L.w,L.h,L.phys?27:40);L.image=im;layers.push(mesh(L,im,size.nx,size.ny))})]);for(const [i,name,w,h]of[[0,'smile',58,36],[1,'laugh',62,43],[2,'surprise',19,27],[3,'pout',29,10]]){const image=cut(featureAtlas,[(i%2)*cw,Math.floor(i/2)*ch,cw,ch],16),L={name:'refined-'+name,bn:'refinedMouth',facePart:name,x:323-w/2,y:219-h/2,w,h,z:8+i*.01,depth:1.02,group:'head',opacity:1};layers.push(mesh(L,image,6,4))}layers.sort((a,b)=>order(a)-order(b)||a.z-b.z);metrics.parts=layers.length;
 window.autoRig={metrics,layers,seq,face,chest,physics,project:(x,y)=>mapping().map(x,y),inspectGrip:()=>layers.filter(l=>l.arm).map(l=>({name:l.name,actual:armPoint(l,...l.arm.grip,seq.presentation),target:l.name==='handwear_2'?chestGeometry(seq).left:chestGeometry(seq).right,height:l.handBox.h})),inspectPose:()=>layers.filter(l=>l.arm).map(l=>({name:l.name,shoulder:armPoint(l,...l.arm.shoulder,seq.presentation),elbow:armPoint(l,...l.arm.elbow,seq.presentation),wrist:armPoint(l,...l.arm.wrist,seq.presentation)})),source:data.pipeline,skeleton:estimateSkeletonFromBounds(data.layers.map(l=>({name:l.name,x:l.x,y:l.y,width:l.w,height:l.h})),data.canvas.w,data.canvas.h),present:()=>seq.present(),open:()=>seq.open(),reset:()=>seq.reset(),blink:()=>face.blink(),pause(value){paused=value;schedule()},setQuality(value){targetFPS=value===30?30:60;schedule()}};
 window.v03Scene.releaseAssets?.();while(!window.yachtScene?.state.assetReady)await new Promise(resolve=>setTimeout(resolve,30));const replay=window.yachtScene.replay;window.yachtScene.replay=()=>{seq.reset();experience.reset();face.reactionAge=10;face.touches=[];replay()};window.namiExperience={experience,invitation:experience.invitation,face,states:experience.history,react:name=>{face.react(name);schedule()}};window.yachtScene.replay();
 const panel=document.createElement('section');panel.id='lab-controls';panel.innerHTML='<small>V05 · MOBILE EXPERIMENTAL</small><h2>Cámara y cofre</h2><p>PSD generado con See-through. Auto-rig Anime2.5DRig, física procedural y secuencias GSAP. Apertura automática, invitación HTML y seis expresiones al regresar a Nami.</p><button id="rig-present">Presentar cofre</button><button id="rig-blink">Parpadeo</button><button id="rig-replay">Repetir gesto</button><button id="rig-original" hidden>Comparación técnica</button><button id="rig-quality">Alternar 30/60 FPS</button><output id="rig-status"></output>';
 $('#settings').append(panel);$('#rig-present').onclick=()=>seq.present();$('#rig-blink').onclick=()=>face.blink();$('#rig-replay').onclick=()=>seq.reset();$('#rig-original').onclick=()=>{previewOriginal=!previewOriginal;window.v03Scene.draw=previewOriginal?sourceDraw:()=>{};$('#rig-original').textContent=previewOriginal?'Volver al rig por piezas':'Comparar PNG original';schedule()};
 $('#rig-quality').onclick=()=>{targetFPS=targetFPS===60?30:60;schedule()};for(const id of ['yacht-replay','yacht-reset'])document.getElementById(id).addEventListener('click',()=>seq.reset());$('#nami-controls').hidden=false;if(reduced.matches)seq.staticReady();metrics.ready=true;schedule();if(reduced.matches)setTimeout(schedule,100);
}
for(const canvas of [cv,grip,fx,handBack])canvas.setAttribute('aria-hidden','true');
chest.onActivate=()=>{if(reduced.matches)seq.finishOpening();schedule()};chest.onEnvelope=()=>{experience.invitation.show(chest.center);schedule()};
connectPointer(face,()=>t,schedule);
new MutationObserver(schedule).observe($('#scene'),{attributes:true,attributeFilter:['class']});document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(handle);handle=0;last=0;if(!document.hidden)schedule()});reduced.onchange=event=>{last=0;if(event.matches){seq.staticReady();window.yachtScene?.seek(22);setTimeout(schedule,100)}schedule()};cv.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(handle);metrics.ready=false});cv.addEventListener('webglcontextrestored',()=>location.reload());
hit.addEventListener('click',()=>{if(reduced.matches&&seq.phase==='opening')seq.finishOpening();schedule()});
boot().catch(e=>{console.error(e);const p=document.createElement('pre');p.textContent='Error del rig: '+e.message;document.body.append(p)});


window.addEventListener("resize",()=>{schedule();setTimeout(schedule,60)});
