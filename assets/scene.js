// Derived from Valent assets/ocean.js: texture warp, dual sampling and glints.
// Sky is a separate DOM layer. Far/near sea are continuous shader strata in one draw.
export const defaults={speed:1,intensity:1,amplitude:1,direction:15,foam:.65,reflections:.7,horizon:40};
const settings={...defaults};
const scene=document.querySelector('#scene'),canvas=document.querySelector('#water');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const cloudShape=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 140"><path fill="#d5f0fa" d="M22 110C-2 94 15 67 43 69C39 43 67 28 92 43C102 5 157 2 176 36C203 15 239 31 242 53C277 36 306 53 306 76C347 60 376 81 371 103C399 101 408 126 378 130H38Z"/><path fill="#fffef8" d="M25 97C8 77 30 58 54 68C52 42 78 31 98 49C109 12 153 15 169 46C193 25 226 36 230 64C262 43 293 58 296 84C327 69 358 83 354 103C321 113 287 102 260 108C225 122 205 102 177 108C144 118 121 102 91 109C61 115 45 102 25 97Z"/><path d="M93 91Q116 100 138 89M235 93Q254 83 272 91" fill="none" stroke="#e6f6fa" stroke-width="4" stroke-linecap="round"/></svg>`;
const cloudURL='data:image/svg+xml,'+encodeURIComponent(cloudShape);
[[30,-12,14,.98,76],[42,61,6,1,105],[25,28,45,.9,87],[21,78,62,.83,63],[16,-5,73,.85,95],[10,49,82,.7,120]].forEach(([w,x,y,o,d])=>{const c=new Image();c.src=cloudURL;c.className='cloud';c.alt='';c.style.cssText=`--w:${w}%;--x:${x}%;--y:${y}%;--opacity:${o};--duration:${d}s`;document.querySelector('#clouds').append(c)});
const definitions=[['speed','Velocidad',0,2,.05],['intensity','Intensidad',0,2,.05],['amplitude','Amplitud',0,2,.05],['direction','Dirección',-180,180,1],['foam','Espuma',0,1,.01],['reflections','Reflejos',0,1,.01],['horizon','Horizonte',25,65,1]];
const controls=document.querySelector('#controls');
for(const [key,label,min,max,step]of definitions){const el=document.createElement('label');el.className='control';el.innerHTML=`<span>${label}<output id="value-${key}"></output></span><input aria-label="${label}" data-key="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${settings[key]}">`;controls.append(el)}
let dirty=true,paused=false,gl,program,texture,buffer,frame=0,last=0,elapsed=0,previous=0,draws=0,drawTime=0,windowStart=0;
const metrics={status:'loading',fps:0,draws:0,cpuMs:0,width:0,height:0};
function sync(){for(const [key]of definitions){controls.querySelector(`[data-key="${key}"]`).value=settings[key];document.querySelector(`#value-${key}`).value=key==='direction'?`${settings[key]}°`:key==='horizon'?`${settings[key]}%`:settings[key].toFixed(2)}scene.style.setProperty('--horizon',`${settings.horizon}%`);dirty=true}
controls.addEventListener('input',e=>{if(e.target.dataset.key){settings[e.target.dataset.key]=Number(e.target.value);sync();schedule()}});
const toggle=document.querySelector('#settings-toggle'),panel=document.querySelector('#settings');
// Production hides editing controls; opt in with ?editor=1.
const editorEnabled=new URLSearchParams(location.search).get('editor')==='1';
if(editorEnabled)document.documentElement.dataset.editor='1';
function open(value){if(value&&!editorEnabled)return;panel.hidden=!value;toggle.setAttribute('aria-expanded',String(value));if(value)panel.querySelector('button').focus();else toggle.focus()}
toggle.onclick=()=>open(panel.hidden);document.querySelector('#close').onclick=()=>open(false);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)open(false);if(e.key.toLowerCase()==='h'&&e.target.tagName!=='INPUT')open(panel.hidden)});
document.querySelector('#reset').onclick=()=>{Object.assign(settings,defaults);sync();schedule()};
document.querySelector('#pause').onclick=()=>{paused=!paused;scene.classList.toggle('paused',paused);document.querySelector('#pause').textContent=paused?'Reanudar':'Pausar';schedule()};
const vertex=`attribute vec2 a_position;varying vec2 v_uv;void main(){v_uv=(a_position+1.0)*0.5;gl_Position=vec4(a_position,0.,1.);}`;
const fragment=`precision highp float;
varying vec2 v_uv;uniform sampler2D u_water;uniform float u_time,u_intensity,u_amplitude,u_direction,u_foam,u_reflections,u_aspect;
vec3 sampleWater(vec2 uv){return texture2D(u_water,clamp(uv,0.002,0.998)).rgb;}
void main(){
 float depth=1.-v_uv.y;
 // Projective surface: compressed wave detail at the horizon, broad swells nearby.
 float z=1./(depth+.19);
 vec2 p=vec2((v_uv.x-.5)*min(u_aspect,1.4)*(.25+depth*.65)+.5,z*.46);
 float t=u_time;
 vec2 flow=vec2(cos(u_direction),sin(u_direction));
 vec2 q=p-flow*t*.018;
 // Valent's characteristic three interacting displacement fields, unchanged frequencies.
 float a=sin(q.x*42.+q.y*29.-t*1.8);
 float b=sin(q.x*19.-q.y*56.+t*1.35);
 float c=cos(q.x*81.+q.y*38.-t*2.1);
 vec2 warp=vec2(a+b*.45,b+c*.35)*.0065*u_amplitude*u_intensity*(.35+depth*.85);
 // Mirrored repeat permits perspective without NPOT repeat seams or cropped edges.
 vec2 uv=1.-abs(mod(q+warp,2.)-1.);
 vec3 original=sampleWater(uv);
 vec3 shimmer=sampleWater(uv+vec2(c,a)*.0025*u_amplitude);
 vec3 water=mix(original,shimmer,.22);
 float luminance=dot(water,vec3(.299,.587,.114));
 float bands=floor(luminance*9.)/9.;
 vec3 blue=mix(vec3(.015,.19,.46),vec3(.025,.64,.82),smoothstep(.03,.65,bands));
 water=mix(blue,water*vec3(.12,1.25,1.9),.16);
 float crest=smoothstep(.50,.73,luminance)*u_foam;
 water=mix(water,vec3(.81,.97,1.),crest*.9);
 float swell=sin(q.y*24.+sin(q.x*7.-t*.45)*1.9-t*.7);
 float line=smoothstep(.93,.995,swell)*smoothstep(-.25,.7,sin(q.x*19.+q.y*4.+t*.4));
 water=mix(water,vec3(.78,.96,1.),line*u_foam*.32*smoothstep(.01,.25,depth));
 float glint=pow(max(0.,a*.5+b*.3+c*.2),6.);
 float sun=exp(-pow((v_uv.x-.73)/(.09+depth*.3),2.));
 water+=vec3(.16,.23,.22)*glint*u_reflections*(.4+sun);
 water*=1.+.025*u_intensity*sin(p.x*16.+p.y*13.-t*1.1);
 // Independent distant-water color stratum merges without a visible seam.
 water=mix(vec3(.13,.58,.76),water,smoothstep(0.,.12,depth));
 gl_FragColor=vec4(water,1.);
}`;
let locations={};
function dispose(){cancelAnimationFrame(frame);frame=0;if(gl&&!gl.isContextLost()){gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program)}canvas.classList.remove('ready')}
function init(){
 gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'});if(!gl){metrics.status='fallback';return}
 function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 try{const vs=shader(gl.VERTEX_SHADER,vertex),fs=shader(gl.FRAGMENT_SHADER,fragment);program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const position=gl.getAttribLocation(program,'a_position');gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
 for(const name of ['time','intensity','amplitude','direction','foam','reflections','aspect'])locations[name]=gl.getUniformLocation(program,`u_${name}`);
 const image=new Image();image.onload=()=>{if(gl.isContextLost())return;texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);gl.uniform1i(gl.getUniformLocation(program,'u_water'),0);metrics.status='webgl';resize();canvas.classList.add('ready');schedule()};image.onerror=()=>{metrics.status='fallback';dispose()};image.src=new URL('./ocean.webp',import.meta.url).href;
 }catch(e){console.error(e);metrics.status='fallback';dispose()}
}
function resize(){if(metrics.status!=='webgl')return;const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.25);canvas.width=Math.max(1,Math.round(rect.width*dpr));canvas.height=Math.max(1,Math.round(rect.height*dpr));gl.viewport(0,0,canvas.width,canvas.height);gl.uniform1f(locations.aspect,rect.width/rect.height);metrics.width=canvas.width;metrics.height=canvas.height;dirty=true;schedule()}
function schedule(){if(!frame&&metrics.status==='webgl'&&!document.hidden)frame=requestAnimationFrame(render)}
function render(now){frame=0;if(document.hidden||metrics.status!=='webgl')return;const moving=!paused&&!motion.matches;if(previous&&moving)elapsed+=Math.min(now-previous,80)*.001*settings.speed;previous=now;
 if(dirty||(moving&&now-last>=32)){const before=performance.now();gl.useProgram(program);gl.uniform1f(locations.time,elapsed);for(const key of ['intensity','amplitude','foam','reflections'])gl.uniform1f(locations[key],settings[key]);gl.uniform1f(locations.direction,settings.direction*Math.PI/180);gl.drawArrays(gl.TRIANGLES,0,6);dirty=false;last=now;draws++;metrics.draws++;drawTime+=performance.now()-before;if(now-windowStart>=1000){metrics.fps=Math.round(draws*1000/(now-windowStart));metrics.cpuMs=+(drawTime/draws).toFixed(2);draws=0;drawTime=0;windowStart=now;document.querySelector('#stats').value=`${metrics.fps} FPS · ${canvas.width} × ${canvas.height} · WebGL`}}
 if(moving)schedule();
}
new ResizeObserver(resize).observe(document.querySelector('#ocean'));
document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(frame);frame=0;previous=0;if(!document.hidden)schedule()});motion.addEventListener('change',()=>{dirty=true;previous=0;schedule()});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();metrics.status='context-lost';dispose()});canvas.addEventListener('webglcontextrestored',()=>{metrics.status='loading';init()});
window.addEventListener('pagehide',dispose,{once:true});
// Stable integration points for future objects and diagnostics, no scene content added.
window.oceanScene={settings,metrics,layers:{sky:document.querySelector('.sky'),ocean:document.querySelector('#ocean'),distant:document.querySelector('#distant-objects'),near:document.querySelector('#near-objects')},set(values){for(const [key,,min,max]of definitions)if(Number.isFinite(values[key]))settings[key]=Math.min(max,Math.max(min,values[key]));sync();schedule()}};
sync();init();

