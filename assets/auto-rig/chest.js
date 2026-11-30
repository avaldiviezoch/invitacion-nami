import {loadImage,cut} from './atlas.js';
import {chestGeometry,texturedQuad} from './chest-geometry.js';
export class Chest{
 constructor(canvas,button,sequence){this.ctx=canvas.getContext('2d');this.canvas=canvas;this.button=button;this.sequence=sequence;this.images={};this.openCount=0;this.screen=null;this.envelopeSelected=false;
 this.envelopeButton=document.createElement('button');this.envelopeButton.id='envelope-hit';this.envelopeButton.setAttribute('aria-label','Seleccionar sobre sellado');this.envelopeButton.disabled=true;button.after(this.envelopeButton);
 this.status=document.createElement('span');this.status.className='sr-only';this.status.setAttribute('role','status');button.after(this.status);
 button.addEventListener('click',()=>{if(sequence.open()){this.openCount++;this.status.textContent='Nami abre el cofre';this.onActivate?.()}});
 this.envelopeButton.addEventListener('click',()=>{if(sequence.phase!=='revealed')return;this.envelopeSelected=true;this.status.textContent='Sobre seleccionado. Su contenido se añadirá en la próxima fase.';dispatchEvent(new CustomEvent('invitation:envelope',{detail:{version:'V03_STORYBOARD_INTERACTIVO',status:'content-pending'}}));this.onEnvelope?.()});
 }
 async load(){const atlas=await loadImage(new URL('./props-storyboard-atlas.png',import.meta.url).href);this.images={body:cut(atlas,[20,140,685,340],170),lid:cut(atlas,[725,72,715,420],170),inner:cut(atlas,[17,568,696,470],170),envelope:cut(atlas,[740,590,700,455],170)}}
 target(button,points,enabled,label){const xs=points.map(p=>p.x),ys=points.map(p=>p.y),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(44,Math.max(...xs)-x),h=Math.max(44,Math.max(...ys)-y);Object.assign(button.style,{left:(x-(w-(Math.max(...xs)-x))/2)+'px',top:(y-(h-(Math.max(...ys)-y))/2)+'px',width:w+'px',height:h+'px'});button.disabled=!enabled;button.setAttribute('aria-label',label);return{x,y,w,h}}
 draw(map,t){const ctx=this.ctx,s=this.sequence,g=chestGeometry(s),o=Math.max(0,Math.min(1,s.opening)),r=Math.min(devicePixelRatio||1,1.5),ww=innerWidth,hh=innerHeight;if(this.canvas.width!==Math.round(ww*r)||this.canvas.height!==Math.round(hh*r)){this.canvas.width=Math.round(ww*r);this.canvas.height=Math.round(hh*r)}ctx.setTransform(r,0,0,r,0,0);ctx.clearRect(0,0,ww,hh);
 const project=points=>points.map(p=>map(p.x,p.y,1)),quad=(image,points,alpha=1)=>texturedQuad(ctx,image,project(points),alpha),base=map(g.cx,g.front),left=map(g.cx-g.w/2,g.front),right=map(g.cx+g.w/2,g.front),sw=Math.hypot(right.x-left.x,right.y-left.y);this.center=base;this.width=sw;
 const closed=[{x:g.cx-g.w/2,y:g.hinge},{x:g.cx+g.w/2,y:g.hinge},...g.body.slice(2)];this.screen=this.target(this.button,project(closed),s.phase==='ready','Abrir el cofre');this.button.style.pointerEvents=s.phase==='ready'?'auto':'none';
 // Interior is behind the lid, envelope and front wall. The lid uses one shared 3D hinge.
 if(o>.01){quad(this.images.inner,g.floor);const pts=project(g.floor);ctx.save();ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.clip();ctx.fillStyle='#541f2aaa';ctx.fillRect(0,0,ww,hh);ctx.restore()}
 const reveal=s.envelope,ey=635-reveal*38-Math.sin(t*1.1)*1.3*reveal,ew=236,env=[{x:g.cx-ew/2+9,y:ey},{x:g.cx+ew/2-9,y:ey},{x:g.cx+ew/2,y:ey+112},{x:g.cx-ew/2,y:ey+112}];
 if(reveal>.005)quad(this.images.envelope,env,reveal);
 const blend=Math.max(0,Math.min(1,(o-.12)/.42));quad(this.images.lid,g.lid,1-blend);quad(this.images.inner,g.lid,blend);
 quad(this.images.body,g.body);
 if(o>.01){ctx.save();ctx.globalCompositeOperation='screen';const glow=ctx.createRadialGradient(base.x,base.y-sw*.05,0,base.x,base.y-sw*.05,sw*.9);glow.addColorStop(0,`rgba(255,228,128,${o*.65})`);glow.addColorStop(.35,`rgba(255,173,44,${o*.23})`);glow.addColorStop(1,'rgba(255,169,44,0)');ctx.fillStyle=glow;ctx.fillRect(base.x-sw,base.y-sw,sw*2,sw*1.7);
 for(let i=0;i<32;i++){const f=(t*.17+i*.618)%1,x=base.x+Math.sin(i*12.8)*sw*.38,y=base.y-f*sw*.72;ctx.globalAlpha=o*(1-f)*.75;ctx.fillStyle=i%3?'#ffe4a1':'#fffbe4';ctx.beginPath();ctx.arc(x,y,Math.max(.7,sw*.004)*(1+i%2*.4),0,Math.PI*2);ctx.fill()}ctx.restore()}
 this.envelopeScreen=this.target(this.envelopeButton,project(env.slice(0,2).concat([{x:env[2].x,y:g.front},{x:env[3].x,y:g.front}])) ,s.phase==='revealed','Seleccionar sobre sellado');this.envelopeButton.style.pointerEvents=s.phase==='revealed'?'auto':'none';
 if(this.envelopeSelected&&s.phase==='revealed'){ctx.save();ctx.strokeStyle='#ffe4a8';ctx.lineWidth=1.5;const q=this.envelopeScreen;ctx.shadowColor='#ffd16a';ctx.shadowBlur=14;ctx.strokeRect(q.x+4,q.y+4,q.w-8,q.h-8);ctx.restore()}
 this.geometry=g;
 }
 hide(){this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);for(const b of[this.button,this.envelopeButton]){b.disabled=true;b.style.pointerEvents='none';b.style.width='0px'}}
}
