export class Physics{
 constructor(){this.gazeX={x:0,v:0};this.gazeY={x:0,v:0};this.head={x:0,v:0};this.chains=new Map()}
 spring(s,target,k,d,dt){window.RigRuntime.spring(s,target,k,d,Math.min(dt,.05));return s.x}
 secondary(id,t,dt,force=0){if(!this.chains.has(id))this.chains.set(id,{a:{x:0,v:0},b:{x:0,v:0}});const c=this.chains.get(id),wind=Math.sin(t*(.62+(id%4)*.11)+id*1.13)*2+Math.sin(t*(1.51+(id%3)*.19)+id*.7)*.8+force;this.spring(c.a,wind,42+(id%3)*9,8+(id%2),dt);this.spring(c.b,c.a.x,11+(id%5)*2,2.5+(id%3)*.3,dt);return c.b.x-c.a.x*.25}
}
