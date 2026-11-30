import {sampleCamera,cameraTimeline} from './auto-rig/camera-track.js';
// V03 camera + actress; all boat material and ocean assets are inherited unchanged.
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const config={cameraDuration:9.8,zoom:1,wind:1,characterSize:1,actorX:.225,actorTop:.16,deckY:.575};
const state={ready:false,phase:'loading',cameraProgress:0,scale:1,tx:0,ty:0,meshStrips:0,frames:0};
const image=new Image(),texture=document.createElement('canvas'),textureCtx=texture.getContext('2d');
let assetError=null,lastWidth=0,lastHeight=0,manualCamera=null;
function smooth(t){return t*t*t*(t*(t*6-15)+10)}
function camera({width,height,w,h,time,x,y}){
 const yacht=window.yachtScene,start=1.8+yacht.config.duration/yacht.config.speed+1.1;
 const frame=sampleCamera(manualCamera===null?(time-start)*cameraTimeline.duration()/config.cameraDuration:manualCamera*cameraTimeline.duration(),motion.matches),close=frame.close;
 const unit=w*.225/1316*config.characterSize,view=window.invitationView?.progress||0,mobile=width<900,heroUnit=Math.min(width*.76/350,height*.78/850)*config.zoom,readingUnit=Math.min(width*.52/350,height*.27/300),endUnit=mobile?heroUnit+(readingUnit-heroUnit)*view:heroUnit,scale=Math.exp(Math.log(endUnit/unit)*close),angle=yacht.state.angle,co=Math.cos(angle),si=Math.sin(angle),lx=(config.actorX-.5)*w+(330-350)*unit,ly=(config.deckY-.91)*h+(16-1316)*unit;
 const fx=x+lx*co-ly*si,fy=y+lx*si+ly*co,tx=(1-scale)*fx+(width*(.5-(width>=900?.24:0)*(window.invitationView?.progress||0))-fx)*close,ty=(1-scale)*fy+(height*(mobile?(.085-.06*view):.045)-fy)*close;
 state.close=close;state.depth=frame.depth;state.cameraProgress=close;state.scale=scale;state.tx=tx;state.ty=ty;state.phase=close===0?'aboard':close>=.999?'portrait':'approaching';
 return {scale,tx,ty,close};
}
function draw(){}
window.v03Scene={config,state,camera,draw,replay(){manualCamera=null;window.yachtScene?.replay()},set(values){for(const key of Object.keys(config))if(Number.isFinite(values[key]))config[key]=values[key]},setCamera(progress){manualCamera=progress===null?null:Math.max(0,Math.min(1,progress));window.yachtScene?.seek(window.yachtScene.state.elapsed||12)}};
// Install render hooks before importing the boat, so actor is already on deck in its first frame.
state.ready=false;state.phase='loading';window.v03Scene.ready=new Promise(resolve=>{window.v03Scene.releaseAssets=()=>{state.ready=true;state.phase='aboard';resolve()}});
async function setup(){await import('./yacht.js');
const panel=document.createElement('section');panel.id='nami-controls';panel.innerHTML='<span class="section-label">V03 · EXPERIMENTAL</span><h2>Nami, a bordo</h2><p>Acercamiento continuo después de la llegada.</p><div id="nami-fields"></div><button id="nami-replay">Repetir experiencia</button><button id="nami-wide">Plano general</button><button id="nami-auto">Cámara automática</button><button id="nami-export">Exportar V03 JSON</button><output id="nami-status" class="status" aria-live="polite"></output>';
document.querySelector('#yacht-controls').after(panel);
document.querySelector('#yacht-controls .section-label').textContent='V02 · BASE APROBADA';
for(const id of ['yacht-replay','yacht-reset'])document.getElementById(id).addEventListener('click',()=>{manualCamera=null});
for(const [key,label,min,max,step,unit]of [['cameraDuration','Duración de acercamiento',4,14,.5,'s'],['zoom','Acercamiento final',.75,1.25,.01,'×'],['wind','Brisa del cabello y velo',0,2,.05,'×'],['characterSize','Escala de Nami',.8,1.2,.01,'×'],['actorX','Apoyo sobre cubierta · X',.18,.27,.001,''],['deckY','Apoyo sobre cubierta · Y',.565,.59,.001,'']]){const el=document.createElement('label');el.className='control';el.innerHTML=`<span>${label}<output id="nami-${key}">${config[key]}${unit}</output></span><input aria-label="${label}" data-nami="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${config[key]}">`;panel.querySelector('#nami-fields').append(el);el.querySelector('input').oninput=e=>{config[key]=Number(e.target.value);el.querySelector('output').value=config[key].toFixed(2)+unit}}
panel.querySelector('#nami-replay').onclick=()=>window.v03Scene.replay();panel.querySelector('#nami-wide').onclick=()=>{manualCamera=0;window.yachtScene.seek(12)};panel.querySelector('#nami-auto').onclick=()=>{manualCamera=null;window.yachtScene.seek(12)};
panel.querySelector('#nami-export').onclick=()=>{const blob=new Blob([JSON.stringify({version:'V05_INVITACION_NAMI_MOBILE_REFINED',approval:'experimental',ocean:{...window.oceanScene.settings},yacht:{...window.yachtScene.config},nami:{...config}},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='V05_INVITACION_NAMI_MOBILE_REFINED.config.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
const updateStatus=()=>{if(document.hidden)return;const names={loading:'Cargando',aboard:'A bordo',approaching:'Acercamiento',portrait:'Retrato',error:'Error'};panel.querySelector('#nami-status').value=assetError||`${names[state.phase]} · cámara ${state.scale.toFixed(2)}×`};
setInterval(updateStatus,1000);updateStatus();
}
setup();




