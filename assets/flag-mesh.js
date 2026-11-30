// Direct reference texture mapping: the original flag is sampled, never redrawn.
export function textureTriangle(ctx,image,s,d){
 const den=s[0][0]*(s[1][1]-s[2][1])+s[1][0]*(s[2][1]-s[0][1])+s[2][0]*(s[0][1]-s[1][1]);
 const coeff=axis=>{
  const a=(d[0][axis]*(s[1][1]-s[2][1])+d[1][axis]*(s[2][1]-s[0][1])+d[2][axis]*(s[0][1]-s[1][1]))/den;
  const c=(d[0][axis]*(s[2][0]-s[1][0])+d[1][axis]*(s[0][0]-s[2][0])+d[2][axis]*(s[1][0]-s[0][0]))/den;
  return [a,c,d[0][axis]-a*s[0][0]-c*s[0][1]];
 };
 const x=coeff(0),y=coeff(1);ctx.save();ctx.beginPath();ctx.moveTo(...d[0]);ctx.lineTo(...d[1]);ctx.lineTo(...d[2]);ctx.closePath();ctx.clip();ctx.transform(x[0],y[0],x[1],y[1],x[2],y[2]);ctx.drawImage(image,0,0);ctx.restore();
}
