// V02 additive compositing. Never writes to V01's renderer, styles, or settings.
import './scene.js';
import {textureTriangle} from './flag-mesh.js';
const root=document.querySelector('#near-objects');
const canvas=document.createElement('canvas');canvas.id='yacht-canvas';canvas.setAttribute('aria-hidden','true');root.append(canvas);
const ctx=canvas.getContext('2d',{alpha:true,willReadFrequently:true});
const yachtTexture=document.createElement('canvas'),yachtContext=yachtTexture.getContext('2d');
const foreTexture=document.createElement('canvas');
const flagTexture=document.createElement('canvas'),flagContext=flagTexture.getContext('2d');flagTexture.width=256;flagTexture.height=160;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const defaults=Object.freeze({size:1,vertical:65,speed:1,duration:8,bob:1,roll:1,foam:.7,splashes:.65,wake:1,flagSpeed:1});
const config={...defaults};
const fields=[['size','Tamaño del yate',.55,1.35,.01,'×'],['vertical','Posición vertical',49,82,.1,'%'],['speed','Velocidad de navegación',.3,2,.05,'×'],['duration','Duración de entrada',3,16,.5,'s'],['bob','Amplitud del balanceo',0,2,.05,'×'],['roll','Intensidad de inclinación',0,2,.05,'×'],['foam','Espuma del casco',0,1,.01,''],['splashes','Salpicaduras',0,1,.01,''],['wake','Longitud de estela',0,2,.05,'×'],['flagSpeed','Ondulación de bandera',0,2,.05,'×']];
const section=document.createElement('section');section.id='yacht-controls';section.innerHTML='<span class="section-label">V02 · EXPERIMENTAL</span><h2>Navegación del yate</h2><p class="section-note">Entrada desde estribor, llegada y flotación.</p><div id="yacht-fields"></div><div class="yacht-actions"><button id="yacht-replay">Repetir entrada</button><button id="yacht-reset">Restablecer yate</button><button id="config-export">Exportar JSON</button><button id="config-import">Importar JSON</button><input id="config-file" type="file" accept="application/json,.json" hidden></div><output id="yacht-status" aria-live="polite">Preparando recursos…</output>';
document.querySelector('#stats').after(section);
for(const [key,label,min,max,step,unit]of fields){const labelElement=document.createElement('label');labelElement.className='control';labelElement.innerHTML=`<span>${label}<output id="yacht-value-${key}"></output></span><input type="range" data-yacht="${key}" aria-label="${label}" min="${min}" max="${max}" step="${step}" value="${config[key]}">`;section.querySelector('#yacht-fields').append(labelElement)}
const status=section.querySelector('#yacht-status');
let width=0,height=0,ratio=1,time=0,waveTime=0,oceanTime=0,previous=0,lastDraw=0,frame=0,loaded=false,renderCount=0,cpuTotal=0,lastMeasure=0,measureFrames=0;
let gl,seaProgram,seaTime;
const particles=[],trail=[];
const state={phase:'loading',progress:0,x:0,y:0,angle:0,velocity:0,draws:0,fps:0,cpuMs:0,particles:0,assetReady:false,flagVertices:0};
const yacht=new Image(),flag=new Image();
function load(image,url){return new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error(`No se pudo cargar ${url}`));image.src=url})}
function sync(){for(const [key,,,,,unit]of fields){section.querySelector(`[data-yacht="${key}"]`).value=config[key];section.querySelector(`#yacht-value-${key}`).value=`${config[key].toFixed(key==='duration'?1:2)}${unit}`}}
section.addEventListener('input',e=>{const key=e.target.dataset.yacht;if(key){config[key]=Number(e.target.value);sync();requestDraw()}});
function set(values){for(const [key,,min,max]of fields)if(Number.isFinite(values?.[key]))config[key]=Math.min(max,Math.max(min,values[key]));sync();requestDraw()}
function replay(){time=0;previous=0;particles.length=0;trail.length=0;state.phase='waiting';state.progress=0;status.value='Mar abierto · entrada en 1,8 s';requestDraw()}
section.querySelector('#yacht-replay').onclick=replay;
section.querySelector('#yacht-reset').onclick=()=>{Object.assign(config,defaults);sync();replay()};
function exportConfig(){return {version:'V02_YATE_NAVEGACION',approval:'experimental',ocean:{...window.oceanScene.settings},yacht:{...config}}}
section.querySelector('#config-export').onclick=()=>{const blob=new Blob([JSON.stringify(exportConfig(),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='V02_YATE_NAVEGACION.config.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status.value='Configuración exportada'};
const file=section.querySelector('#config-file');section.querySelector('#config-import').onclick=()=>file.click();file.onchange=async()=>{try{const data=JSON.parse(await file.files[0].text());if(data.version!=='V02_YATE_NAVEGACION'||!data.yacht)throw Error('Versión incompatible');set(data.yacht);if(data.ocean)window.oceanScene.set(data.ocean);replay();status.value='Configuración importada'}catch(e){status.value=`No se importó: ${e.message}`}file.value=''};
function resize(){const rect=root.getBoundingClientRect();width=rect.width;height=rect.height;ratio=Math.min(devicePixelRatio||1,1.25);canvas.width=Math.max(1,Math.round(width*ratio));canvas.height=Math.max(1,Math.round(height*ratio));ctx.setTransform(ratio,0,0,ratio,0,0);requestDraw()}
function requestDraw(){if(!frame&&loaded&&!document.hidden)frame=requestAnimationFrame(render)}
function pseudo(seed){return (Math.sin(seed*127.1+311.7)*43758.5453)%1+.5}
function seaPhase(){return oceanTime}
function waterline(x,t){return .965-.235*x+Math.sin(x*24-t*1.8)*.012+Math.sin(x*49+t*1.35)*.006}
function drawHull(w,h,t){
 ctx.save();ctx.beginPath();ctx.moveTo(-w*.5,-h*.91);ctx.lineTo(w*.5,-h*.91);
 for(let i=60;i>=0;i--){const u=i/60;ctx.lineTo((u-.5)*w,(waterline(u,t)-.91)*h)}
 ctx.closePath();ctx.clip();ctx.drawImage(yachtTexture,-w*.5,-h*.91,w,h);ctx.restore();
}
// Original yacht pixels re-composited in front of the actor: foredeck gunwale
// and fine metal railings. This mask changes no boat design or source asset.
function drawForeground(ctx,w,h){
 const polygons=[
  [[0,.605],[.28,.583],[.60,.562],[1,.586],[1,1],[0,1]],
  [[.05,.477],[.28,.458],[.40,.457],[.60,.464],[.72,.475],[.92,.499],[.92,.507],[.72,.483],[.60,.472],[.40,.465],[.28,.466],[.05,.485]],
  [[.290,.470],[.296,.470],[.311,.591],[.304,.591]],
  [[.401,.465],[.407,.465],[.421,.575],[.414,.575]],
  [[.548,.470],[.554,.470],[.568,.565],[.561,.565]],
  [[.643,.476],[.649,.476],[.660,.561],[.653,.561]]
 ];
 if(!foreTexture.width||foreTexture.width===300){
  foreTexture.width=yacht.naturalWidth;foreTexture.height=yacht.naturalHeight;
  const fc=foreTexture.getContext('2d',{willReadFrequently:true}),mask=document.createElement('canvas');mask.width=foreTexture.width;mask.height=foreTexture.height;const mc=mask.getContext('2d',{willReadFrequently:true});
  mc.fillStyle='white';mc.beginPath();for(const polygon of polygons){polygon.forEach(([u,v],i)=>{if(i===0)mc.moveTo(u*mask.width,v*mask.height);else mc.lineTo(u*mask.width,v*mask.height)});mc.closePath()}mc.fill();
  fc.drawImage(yacht,0,0);const pixels=fc.getImageData(0,0,foreTexture.width,foreTexture.height),selection=mc.getImageData(0,0,mask.width,mask.height);
  for(let i=0;i<pixels.data.length;i+=4){const v=Math.floor(i/4/foreTexture.width)/foreTexture.height,r=pixels.data[i]/255,g=pixels.data[i+1]/255,b=pixels.data[i+2]/255,max=Math.max(r,g,b),min=Math.min(r,g,b),sat=max?1-min/max:0;
   const metal=sat<.20||(max>.76&&sat<.30)||(max<.15&&sat<.43);
   if(!selection.data[i+3]||(v<.56&&!metal))pixels.data[i+3]=0;
  }fc.putImageData(pixels,0,0);
 }
 ctx.save();ctx.beginPath();ctx.moveTo(-w*.5,-h*.91);ctx.lineTo(w*.5,-h*.91);for(let i=60;i>=0;i--){const u=i/60;ctx.lineTo((u-.5)*w,(waterline(u,seaPhase())-.91)*h)}ctx.closePath();ctx.clip();ctx.drawImage(foreTexture,-w*.5,-h*.91,w,h);ctx.restore();window.yachtScene.foregroundTexture=foreTexture;
}
function drawFlag(w,h,t){
 // Separate textile mesh: 36 textured strips with wind-propagated vertical offsets.
 const poleX=w*.302,poleY=-h*.81,flagW=w*.137,flagH=flagW*.66;
 ctx.strokeStyle='#34465a';ctx.lineWidth=Math.max(1,w*.003);ctx.beginPath();ctx.moveTo(poleX,-h*.69);ctx.lineTo(poleX,poleY-flagH*.97);ctx.stroke();
 ctx.strokeStyle='#e6f2ff';ctx.lineWidth=Math.max(.7,w*.0013);ctx.beginPath();ctx.moveTo(poleX-1,-h*.69);ctx.lineTo(poleX-1,poleY-flagH*.97);ctx.stroke();
 for(let i=0;i<28;i++){const u=i/28,v=(i+1)/28;const dy=Math.sin(u*8-t*config.flagSpeed*4.2)*flagH*.075*u,dy2=Math.sin(v*8-t*config.flagSpeed*4.2)*flagH*.075*v;ctx.save();ctx.translate(poleX+u*flagW,poleY-flagH*.94+dy);ctx.transform(1,(dy2-dy)/(flagW/28),0,1,0,0);ctx.drawImage(flagTexture,u*256,0,256/28+1,160,0,0,flagW/28+.45,flagH*(1-.08*u));ctx.restore()}
 state.flagVertices=58;
}
function strokeFoam(points,alpha,lineWidth){ctx.beginPath();for(let i=0;i<points.length;i++){const p=points[i];if(i===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1])}ctx.strokeStyle=`rgba(221,250,255,${alpha})`;ctx.lineWidth=lineWidth;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke()}
function drawContact(w,h,t,travel){
 const strength=config.foam*(.45+travel*.55);
 // Broken whitewater rivulets follow the projected hull and crest mask.
 for(let j=0;j<5;j++){const pts=[];for(let i=0;i<=68;i++){const u=.21+i/68*.74;const x=(u-.5)*w;const ripple=Math.sin(i*.7+t*2.3+j*2)*(.7+j*.35);const y=(waterline(u,t)-.91)*h+j*w*.003+ripple;pts.push([x,y])}
 ctx.setLineDash([w*.027,w*.009,w*.011,w*.016]);ctx.lineDashOffset=-t*12-j*7;strokeFoam(pts,strength*(.62-j*.085),w*(.0038-j*.0004));ctx.setLineDash([])}
 // A shallow irregular foam sheet hides the submerged edge, with torn filaments.
 const wash=[];for(let i=0;i<=72;i++){const u=.225+i/72*.72;wash.push([(u-.5)*w,(waterline(u,t)-.91)*h+w*.003])}
 strokeFoam(wash,config.foam*.25,w*.015);
 for(let j=0;j<85;j++){
  const seed=j*13.71,u=.23+(j/85)*.70,phase=(t*.42+j*.618)%1;
  const x=(u-.5)*w+Math.sin(seed+t)*w*.003,y=(waterline(u,t)-.91)*h;
  const length=w*(.009+Math.abs(Math.sin(seed))*.019),spread=w*(.002+phase*.012);
  const points=[];for(let k=0;k<7;k++){const f=k/6;points.push([x+f*length,y+spread+Math.sin(f*4.7+seed+t*1.8)*w*.003])}
  strokeFoam(points,config.foam*(.42+travel*.45)*(1-phase*.7),Math.max(.7,w*.0023));
 }
 for(let j=0;j<38;j++){
  const u=.23+j/38*.70,phase=(t*.5+j*.381)%1,x=(u-.5)*w,y=(waterline(u,t)-.91)*h;
  const length=w*(.016+Math.abs(Math.sin(j*7.1))*.025),rise=w*(.003+phase*.007);
  ctx.beginPath();ctx.moveTo(x,y-w*.002);ctx.bezierCurveTo(x+length*.2,y-rise,x+length*.33,y+rise*.2,x+length*.5,y);ctx.bezierCurveTo(x+length*.8,y-rise*.4,x+length,y+rise,x+length*1.2,y+rise*.7);ctx.bezierCurveTo(x+length*.55,y+rise*1.8,x+length*.2,y+rise*.6,x,y+w*.003);ctx.closePath();ctx.fillStyle=`rgba(223,253,255,${config.foam*(.55+travel*.35)*(1-phase*.45)})`;ctx.fill();
 }
 // Bow impact wisps fan outward rather than outlining the entire boat.
 for(let j=0;j<7;j++){const f=(t*.75+j/7)%1;const x=-w*.265-f*w*.09,y=(waterline(.235,t)-.91)*h+f*w*.03;const pts=[];for(let i=0;i<12;i++){const u=i/11;pts.push([x+u*w*.08,y+Math.sin(u*3.1)*w*.012*(1-f)])}strokeFoam(pts,(1-f)*strength*.7,w*.004*(1-f)+.4)}
}
function emit(x,y,w,h,travel,dt,t){
 const count=Math.min(5,Math.floor((travel*22+3)*config.splashes*dt+((Math.sin(t*20)>.4)?1:0)));
 for(let i=0;i<count&&particles.length<170;i++){const seed=t*37+i*17;const r=Math.abs(pseudo(seed)%1);particles.push({x:x-w*.265,y:y+(waterline(.235,t)-.91)*h,vx:-(15+r*40)*(w/390),vy:-(22+r*55)*(w/390),age:0,life:.45+r*.6,size:(.6+r*1.3)*(w/390)})}
}
function drawParticles(dt){for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.age+=dt;if(p.age>p.life){particles.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=105*dt;ctx.globalAlpha=(1-p.age/p.life)*config.splashes;ctx.strokeStyle='#edfdff';ctx.lineWidth=p.size;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx*.022,p.y-p.vy*.025);ctx.stroke()}ctx.globalAlpha=1}
function drawWake(x,y,w,h,t,travel,dt){
 if(config.wake===0){trail.length=0;return}
 const sternX=x+w*.43,sternY=y+(waterline(.93,t)-.91)*h;
 if(travel>.06&&(!trail.length||Math.abs(trail[trail.length-1].x-sternX)>w*.018))trail.push({x:sternX,y:sternY,age:0});
 for(let i=trail.length-1;i>=0;i--){const p=trail[i];p.age+=dt;if(p.age>3.7*config.wake){trail.splice(i,1);continue}const f=p.age/(3.7*config.wake);const spread=(.018+f*.07)*w;for(let side=-1;side<=1;side+=2){const pts=[];for(let k=0;k<10;k++){const u=k/9;pts.push([p.x+u*w*.07*config.wake,p.y+side*spread+Math.sin(u*6+t*2+i)*2])}strokeFoam(pts,(1-f)*config.foam*.22,w*.003)}}
 // Current wake remains attached to the stern while the historical wake dissipates.
 if(travel>.01){for(let j=0;j<8;j++){const pts=[];for(let k=0;k<30;k++){const u=k/29;pts.push([sternX+u*w*.7*config.wake,sternY+(j-3.5)*w*(.003+u*.01)+Math.sin(u*18-t*3+j)*w*.003])}strokeFoam(pts,travel*config.foam*(.22-j*.013),w*.002)}}
}
function drawReflection(w,h,t){ctx.save();ctx.globalAlpha=.075;for(let j=0;j<11;j++){const u=j/11;ctx.save();ctx.beginPath();ctx.rect(-w*.42,(.01+u*.13)*h,w*.88,h*.009);ctx.clip();ctx.translate(Math.sin(t*1.7+j)*w*.008,h*.08);ctx.scale(1,-.24);ctx.drawImage(yachtTexture,-w*.5,-h*.91,w,h);ctx.restore()}ctx.restore()}
function render(now){frame=0;if(!loaded||document.hidden)return;const moving=!document.querySelector('#scene').classList.contains('paused')&&!motion.matches;
 const delta=previous?Math.min((now-previous)/1000,.075):0;previous=now;
 if(now-lastDraw<32&&moving){requestDraw();return}const dt=moving?Math.min((now-lastDraw)/1000,.075):0;lastDraw=now;
 const before=performance.now();if(moving){time+=dt;waveTime+=dt;oceanTime+=dt*window.oceanScene.settings.speed}
 const t=seaPhase();const w=Math.min(width*.87,690)*config.size,h=w*yacht.naturalHeight/yacht.naturalWidth;
 const duration=config.duration/config.speed,sequenceTime=motion.matches?1.8+duration:time,raw=Math.max(0,(sequenceTime-1.8)/duration),p=Math.min(raw,1),ease=1-Math.pow(1-p,3);
 const start=width+w*.55+25,target=width*.5;
 let x=start+(target-start)*ease;let travel=raw<1&&time>=1.8?Math.pow(1-p,2):0;
 const arrival=Math.max(0,time-1.8-duration);const inertia=raw>=1?Math.sin(arrival*3.3)*Math.exp(-arrival*1.5)*w*.013:0;x-=inertia;
 const bob=(Math.sin(t*1.8)*.7+Math.sin(t*1.35+.8)*.3)*w*.008*config.bob;
 const y=height*config.vertical/100+bob;
 const angle=(Math.sin(t*1.35)*.007+Math.cos(t*2.1)*.003)*config.roll+travel*.013+inertia/w*.6;
 state.progress=p;state.x=x;state.y=y;state.angle=angle;state.velocity=travel;state.phase=sequenceTime<1.8?'waiting':raw<1?'entering':'floating';
 // V03 additive camera/actor hooks. Original boat effect functions are unchanged.
 state.elapsed=time;state.waveTime=waveTime;
 const camera=window.v03Scene?.camera({width,height,w,h,time,x,y})||{scale:1,tx:0,ty:0};
 const textureWidth=camera.scale>1.005?yacht.naturalWidth:Math.round(w*ratio),textureHeight=Math.round(textureWidth*yacht.naturalHeight/yacht.naturalWidth);
 if(yachtTexture.width!==textureWidth){yachtTexture.width=textureWidth;yachtTexture.height=textureHeight;yachtContext.imageSmoothingQuality='high';yachtContext.drawImage(yacht,0,0,textureWidth,textureHeight)}
 const regionTop=camera.scale>1.001?0:Math.max(0,y-h*1.10),regionHeight=camera.scale>1.001?height:Math.min(height-regionTop,h*1.40);
 const pixelHeight=Math.max(1,Math.ceil(regionHeight*ratio));if(canvas.height!==pixelHeight)canvas.height=pixelHeight;canvas.style.top=regionTop+'px';canvas.style.height=regionHeight+'px';ctx.setTransform(ratio,0,0,ratio,0,-regionTop*ratio);
 ctx.clearRect(0,regionTop,width,regionHeight);ctx.translate(camera.tx,camera.ty);ctx.scale(camera.scale,camera.scale);
 if(sequenceTime>=1.8){drawWake(x,y,w,h,t,travel,dt);ctx.save();ctx.translate(x,y);ctx.rotate(angle);drawHull(w,h,t);window.v03Scene?.draw(ctx,{w,h,t:waveTime,zoom:camera.scale});drawForeground(ctx,w,h);drawReflection(w,h,t);drawFlag(w,h,moving?waveTime:waveTime);drawContact(w,h,t,travel);ctx.restore();if(moving)emit(x,y,w,h,travel,dt,waveTime);drawParticles(dt)}
 state.draws++;state.particles=particles.length;cpuTotal+=performance.now()-before;measureFrames++;if(now-lastMeasure>=1000){state.fps=Math.round(measureFrames*1000/(now-lastMeasure));state.cpuMs=+(cpuTotal/measureFrames).toFixed(2);lastMeasure=now;measureFrames=0;cpuTotal=0;const phases={waiting:'Mar abierto',entering:'Navegando',floating:'Flotación'};status.value=`${phases[state.phase]} · ${state.fps} FPS · ${state.cpuMs} ms CPU`}
 if(moving)requestDraw();
}
new ResizeObserver(resize).observe(root);
new MutationObserver(requestDraw).observe(document.querySelector('#scene'),{attributes:true,attributeFilter:['class']});
motion.addEventListener('change',()=>{previous=0;requestDraw()});
document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(frame);frame=0;previous=0;lastDraw=0;if(!document.hidden)requestDraw()});
window.addEventListener('pagehide',()=>{cancelAnimationFrame(frame);particles.length=0;trail.length=0},{once:true});
window.yachtScene={config,defaults,state,set,replay,exportConfig,seek(seconds){time=Math.max(0,seconds);requestDraw()}};
sync();resize();
Promise.all([load(yacht,new URL('./yacht-v02.png',import.meta.url).href),load(flag,new URL('./flag-reference-v02.png',import.meta.url).href)]).then(async()=>{if(window.v03Scene?.ready)await window.v03Scene.ready;textureTriangle(flagContext,flag,[[208,108],[248,126],[202,129]],[[0,0],[256,0],[0,160]]);textureTriangle(flagContext,flag,[[248,126],[237,144],[202,129]],[[256,0],[256,160],[0,160]]);try{const seaGL=document.querySelector('#water').getContext('webgl');const seaProgram=seaGL?.getParameter(seaGL.CURRENT_PROGRAM);if(seaProgram)oceanTime=seaGL.getUniform(seaProgram,seaGL.getUniformLocation(seaProgram,'u_time'))||0}catch{}loaded=true;state.assetReady=true;state.phase='waiting';replay()}).catch(e=>{state.phase='error';status.value=e.message;console.error(e)});












