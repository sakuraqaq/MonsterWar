import {monsterCast} from './Arcana'
import {frames,beastPage,borders,faces} from './Frames'
import {child,debugPose,Skeleton} from './Skeleton'
import {Pose} from './Tracks'
import {clamp} from './Content'
type C=CanvasRenderingContext2D
const {sin,cos,PI}=Math,tau=PI*2
// Source drawings face left. Rig coordinates are fractions of the trimmed sprite.
export const families=[
 'gel','biped','arachnid','wing','biped','quad','hover','biped','coil','biped','hover','quad','quad','biped',
 'arachnid','quad','gel','hover','quad','quad','quad','quad','arachnid','hover','biped','quad',
 'quad','quad','quad','arachnid','arachnid','quad','quad','coil','biped','wing','quad','hover','arachnid','hover',
 'quad','wing','arachnid','quad','arachnid','biped','quad','wing','wing','quad','biped','hover','quad','quad',
 'arachnid','quad','king','arachnid'
]
export function beastBones(id:number,st:Pose):Skeleton{
 const f=families[id-12],m:Skeleton={},[,,sw,sh]=frames[id],w=160*sw/sh
 const [hx,hy]=faces[id-12].map(v=>v*.01)
 const a=st.action,p=st.phase,t=(st.stride??p)*tau, breath=sin(st.time*2.9+id)
 const run=a==='run',attack=a==='attack'||a==='skill1'||a==='skill2'
 const blend=run?(st.speed??1):0,stride=blend*sin(t),lift=blend*(1-cos(2*t))*.5
 const lunge=attack?Math.max(0,sin(PI*clamp((p-.18)/.45,0,1))):0
 const back=attack?sin(PI*clamp(p/.4,0,1)):0
 const hover=f==='wing'||f==='hover'
 const bounce=hover?breath*5:f==='gel'?-20*lift:-3.7*lift+1.1*breath
 const dx=back*9-lunge*16+(a==='hurt'?13*sin(p*PI):0)
 const hit=st.injury||0
 const dy=bounce+back*10-lunge*4+hit*3
 child(m,'root','',0,0,0)
 child(m,'body','root',dx+hit*3,-80+dy,hit*.11+back*.06-lunge*.071+stride*.022)
 const link=(name:string,parent:string,px:number,py:number,ox=0,oy=0,da=0)=>{
  const u=m[parent],x=(px-.5)*w,y=(py-1)*160
  // Offsets in rest space. Convert to a child of the animated parent.
  const [bx,by]=rest[parent];rest[name]=[x,y]
  child(m,name,parent,x-bx+ox,y-by+oy,da)
 }
 const rest:Record<string,number[]>={root:[0,0],body:[0,-80]}
 if(f==='gel'){
  const squeeze=blend*cos(2*t)*8+back*16-lunge*6+breath*3
  link('core','body',.45,.48,-lunge*6,breath*2)
  link('rippleL','body',.26,.33,-squeeze*.3,breath*4)
  link('rippleR','body',.72,.34,squeeze*.3,-breath*3)
  for(let j=0;j<5;j++)link('edge'+j,'root',.14+j*.18,.86,blend*sin(t-j)*4,bounce*.81+breath*2)
  link('crown','body',.48,.14,0,squeeze)
  link('left','body',.12,.61,-squeeze*.83-lunge*9,0)
  link('right','body',.88,.62,squeeze*.82,0)
  link('base','body',.5,.94,0,-dy*.34)
 }else if(f==='coil'){
  link('tail','root',.61,.91,8*stride)
  for(let j=0;j<4;j++)link('scale'+j,j?'scale'+(j-1):'tail',.7-j*.023,.79-j*.109,1.8*sin(st.time*3+j*.67)+2.5*stride,-lunge*2)
  link('fang','body',.12,.31,-lunge*18,-lunge*8)
  link('neck','body',.59,.36,9*stride,-lunge*4)
  link('snout','neck',.26,.21,-lunge*17,6*stride,lunge*.16)
  link('jaw','snout',.25,.37,0,lunge*12)
 }else if(f==='wing'||f==='hover'){
  const flap=sin(st.time*(f==='wing'?10.2:4.2)+id)*(f==='wing'?.9:.38)+back*.7
  link('crown','body',.5,.14,-lunge*6,flap*2)
  link('beak','body',hx,hy,-lunge*10,-stride*5)
  link('leftWing','body',.17,.2,7*flap,22*flap,flap*.15)
  link('rightWing','body',.84,.21,-8*flap,23*flap,-flap*.19)
  link('tail','body',.76,.84,-stride*9,-flap*8)
  for(const side of [-1,1]){
   const wing=side<0?'leftWing':'rightWing'
   link('tip'+side,wing,.5+side*.441,.14,flap*side*4,flap*8,.12*flap*side)
   link('flank'+side,'body',.5+side*.25,.55,-flap*side*4,flap*7)
   link('talon'+side,'flank'+side,.5+side*.24,.84,-lunge*9,-flap*5)
  }
 }else{
  const side=f==='quad'||f==='arachnid'
  link('head','body',hx,hy,-lunge*11+stride*2,-lift*4,lunge*.08)
  link('jaw','head',Math.max(.055,hx-.058),hy+.096,-lunge*6,lunge*10)
  link('back','body',side?.8:.67,.24,0,stride*5)
  if(side){
   const n=f==='arachnid'?(id>=66?8:6):4
   link('haunch','body',.75,.59,-stride*3,3*stride)
   link('breast','body',.35,.56,2*stride,-3*stride)
   if([30,31,37,38,41,43,57,58,61,65].includes(id)){
    for(let j=0;j<3;j++)link('tail'+j,j?'tail'+(j-1):'haunch',.77+.083*j,.52-j*.08,1.7*stride,sin(st.time*4.1-j*.66)*3,.038*breath)
   }
   for(let i=0;i<n;i++){
    const x=.1+i*.8/(n-1)
    const u=t+(i%2)*PI+(n>4?i*.41:i>=2?.53:0)
    const step=-cos(u)*blend, knee=blend*Math.max(0,-sin(u)), sign=x<.5?-1:1
    link('joint'+i,'body',x,.65,step*3+sign*knee*2,-lift*2)
    link('hock'+i,'joint'+i,x+sign*.013,.8,step*3.1+knee*sign*4,-knee*6)
    link('foot'+i,'hock'+i,x,.945,step*6-sign*knee*3,-dy*.84-knee*8)
    link('toe'+i,'foot'+i,x-.031,.978,-step*1.6,-knee*1.5)
   }
   if(id===14){
    link('tailBase','back',.87,.24,breath*3,5*stride,-.07*lunge)
    link('tailBend','tailBase',.71,.08,-7*lunge,-3*stride,.06*breath)
    link('stinger','tailBend',.43,.29,-lunge*19,-6*stride,-lunge*.31)
   }
   if(id===41||id===50||id===26)for(let j=0;j<2;j++){
    link('pincer'+j,'breast',.09+j*.14,.61+j*.15,9*back-18*lunge,(-7+j*14)*back,.13*lunge)
   }
   if(id===61)link('secondJaw','back',.51,.21,-16*lunge,-6*back,.13*lunge)
   if(id===43||id===44)link('horn','head',.44,.12,breath*1.7,-stride*3)
   if(id===54)for(let i=0;i<4;i++)link('pipe'+i,'body',.38+i*.13,.22,0,-lunge*8*sin(i+2*p))
   if(id===66||id===69)link('brood','back',.71,.35,breath*2,3*breath-7*back,.03*breath)
   if(id===67)link('geode','back',.53,.1,0,-lunge*9)
  }else{
   for(let i=0;i<2;i++){
    const side=i?1:-1,q=stride*side
    link('shoulder'+i,'body',.5+.25*side,.36,q*3)
    link('elbow'+i,'shoulder'+i,.5+.33*side,.5,-5*q-lunge*4,3*q)
    link('claw'+i,'elbow'+i,.5+.35*side,.61,-8*q-lunge*12,-lunge*15+back*7,lunge*.13)
    link('hip'+i,'body',.5+.13*side,.61,2*q)
    link('knee'+i,'hip'+i,.5+.15*side,.76,4*q)
    link('heel'+i,'knee'+i,.5+.2*side,.875,4*q,-5*Math.max(0,-q))
    link('foot'+i,'heel'+i,.5+.2*side,.96,6*q,-dy*.86-7*Math.max(0,-q))
   }
   if(f==='king')link('axe','claw0',.15,.55,-15*lunge+11*back,16*lunge-24*back,lunge*.29)
   if(id===62)for(let i=0;i<2;i++)link('upperFist'+i,'shoulder'+i,.14+i*.72,.23,-lunge*18,-11*back,breath*.08)
   if(id===21||id===25)link('dagger','claw0',.08,.69,-19*lunge,9*lunge-9*back,lunge*.2)
  }
 }
 if(id===13||id===19){
  link('earL','head',hx+.07,.092,breath*2,-back*4)
  link('earR','head',hx+.16,.083,-breath*2,lunge*4)
 }
 if(id===65){
  for(const n of [0,1,2]){
   const sway=sin(st.time*4-n*1.8)
   link('muzzle'+n,'body',.14+.05*n,.25+n*.21,-12*lunge+4*sway,2*sway,.042*sway)
   link('fang'+n,'muzzle'+n,.08+.05*n,.31+n*.21,-6*lunge,9*lunge)
  }
 }
 if(id===68)link('mantle','back',.88,.74,7*stride+breath*3,-5*back,breath*.08)
 // The casting socket is also the origin of the in-flight attack.
 const socket=id===14?'stinger':id===68?'axe':id===21||id===25?'dagger':id===65?'muzzle1':m.jaw?'jaw':m.beak?'beak':m.fang?'fang':m.left?'left':'body'
 child(m,'release',socket,-5,0,0)
 // Damp motion at grounded toes independently from the thorax.
 for(const name of Object.keys(m)){
   if(!/^(foot|toe)\d/.test(name))continue
   const j=m[name],k=m[j.parent],target=rest[name][1]
   const py=Math.min(j.y,target+1.5)-j.y
   j.y+=py;j.lx+=sin(k.a)*py;j.ly+=cos(k.a)*py
 }
 return m
}
type Vertex={x:number;y:number;weights:[string,number][]}
export const meshes:Record<number,{bind:Skeleton;vertices:Vertex[];nx:number;ny:number}>={}
export function beastMesh(id:number){
 if(meshes[id])return meshes[id]
 const bind=beastBones(id,{action:'idle',time:0,phase:0})
 const [,,sw,sh]=frames[id],w=160*sw/sh
 const nx=id>=66?18:11,ny=id>=66?14:9,vertices:Vertex[]=[]
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const x=w*(i/nx-.5),y=160*(j/ny-1)
  const weights:[string,number][]=Object.keys(bind).filter(k=>k!=='root').map<[string,number]>(k=>{
   const bone=bind[k],d=(x-bone.x)**2+(y-bone.y)**2
   return [k,1/((d+186)**1.53)]
  }).sort((a,b)=>b[1]-a[1]).slice(0,5)
  const sum=weights.reduce((a,k)=>a+k[1],0)
  weights.forEach(k=>k[1]/=sum)
  vertices.push({x,y,weights})
 }
 return meshes[id]={bind,vertices,nx,ny}
}
const cutouts=new WeakMap<HTMLImageElement,Map<number,HTMLCanvasElement>>()
export function sample(img:Record<string,HTMLImageElement>,id:number):CanvasImageSource{
 const page=img[beastPage(id)],polygon=borders[id]
 if(!polygon)return page
 let cache=cutouts.get(page)
 if(!cache){cache=new Map();cutouts.set(page,cache)}
 if(cache.has(id))return cache.get(id)!
 const [left,top,w,h]=frames[id],crop=document.createElement('canvas')
 crop.width=w;crop.height=h
 const ctx=crop.getContext('2d')!
 ctx.beginPath();for(const [x,y] of polygon)ctx.lineTo(x-left,y-top)
 ctx.closePath();ctx.clip();ctx.drawImage(page,left,top,w,h,0,0,w,h)
 cache.set(id,crop);return crop
}
export function beast(c:C,img:Record<string,HTMLImageElement>,id:number,state:Pose){
 const m=beastBones(id,state),{bind,vertices,nx,ny}=beastMesh(id)
 const [l,t,sw,sh]=frames[id],im=sample(img,id),p=state.phase,sx=borders[id]?0:l,sy=borders[id]?0:t
 const verts=vertices.map(v=>{
  let x=0,y=0
  for(const [key,weight] of v.weights){
   const rest=bind[key],joint=m[key],a=joint.a-rest.a,dx=v.x-rest.x,dy=v.y-rest.y
   x+=weight*(joint.x+dx*cos(a)-dy*sin(a));y+=weight*(joint.y+dx*sin(a)+dy*cos(a))
  }
  return {x,y}
 })
 // Piecewise affine skinning. Clip to slightly expanded triangles to avoid
 // antialias seams between adjacent weighted vertices.
 function triangle(z:number,sign:number,px:number,py:number){
  const a=verts[z],b=verts[z+sign],d=verts[z+sign*(nx+1)]
  const x=(a.x+b.x+d.x)/3,y=(a.y+b.y+d.y)/3
  const border=id>=66?1.093:1.15
  c.save();c.beginPath()
  c.moveTo(x+(a.x-x)*border,y+(a.y-y)*border);c.lineTo(x+(b.x-x)*border,y+(b.y-y)*border)
  c.lineTo(x+(d.x-x)*border,y+(d.y-y)*border);c.closePath();c.clip()
  c.transform((b.x-a.x)*nx/sw*sign,(b.y-a.y)*nx/sw*sign,(d.x-a.x)*ny/sh*sign,(d.y-a.y)*ny/sh*sign,a.x,a.y)
  const x0=sw*px/nx,y0=sh*py/ny,l=Math.max(0,x0+(sign<0?-sw/nx:0)-5),top=Math.max(0,y0+(sign<0?-sh/ny:0)-5)
  const width=Math.min(sw-l,sw/nx+10),height=Math.min(sh-top,sh/ny+10)
  c.drawImage(im,sx+l,sy+top,width,height,l-x0,top-y0,width,height)
  c.restore()
 }
 if(state.sprite!==false)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const n=j*(nx+1)+i;triangle(n,1,i,j);triangle(n+nx+2,-1,i+1,j+1)
 }
 if(state.fx!==false&&['attack','skill1','skill2'].includes(state.action)){
  monsterCast(c,img,id,p,m.release.x,m.release.y,state.action!=='attack',state.variant)
 }
 if(state.skeleton)debugPose(c,m)
 return m
}
