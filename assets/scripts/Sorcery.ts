import {Art, spellCast, stamp, glints, soften, arcing} from './Arcana'
import {archer,bowRelease,volleyRelease,Pose} from './Tracks'
import {solve,Skeleton} from './Skeleton'
import {redClip} from './Berserker'
type C=CanvasRenderingContext2D
const {sin,PI}=Math

// The attachment is solved in character space before the camera and facing flip.
// World-space impacts and persistent effects are composited separately in Paint.
type Blade={grip:Vertex,tip:Vertex}
type TipPath=(p:number)=>Blade
export function enchant(c:C,id:number,st:Pose,b:Blade|Skeleton,front:boolean,img:Art,path?:TipPath){
 const bow=archer(id,st),{phase:p,time:t,action}=st,{x,y}=bow.active?b.grip:b.tip
 if(id===2&&!front)bladeInk(c,st,b,img,path)
 if(action.startsWith('skill')){
  const ch=id*5+Number(action.slice(5))-1
  spellCast(c,img,ch,p,front,x,y,ch===20?volleyRelease:bow.active?bowRelease:.355)
  if(front&&bow.active&&bow.held)stamp(c,img,159,x,y,85*bow.strength,45*bow.strength,0,.9,true)
  return
 }
 if(!front){
  if(id===3&&action==='idle')stamp(c,img,3,0,-101,155,155,t*.19,.92)
  if(action==='dodge')stamp(c,img,id===5?46:19,-73,-63,238,109,0,.84*soften(p))
  if(action==='run'){
   const u=p*2%1
   stamp(c,img,157,-35-u*61,1-11*u,87+17*u,33+24*u,0,.59*soften(u))
  }
  return
 }
 if(action!=='attack'){
  if(st.sprite!==false&&action!=='hurt')stamp(c,img,159,x,y,24+11*sin(t*3),id>=9?42:23,t,.88,true)
  return
 }
 const u=Math.max(0,Math.min(1,(p-.21)/.61)),v=sin(u*PI),k=soften(p)
 if(bow.active){
  const q=bow.held?bow.strength:Math.max(0,1-bow.since*5)
  stamp(c,img,159,x,y,93*q,58*q,t,.9,true)
  if(!bow.held)stamp(c,img,id===5?158:156,x+34+bow.since*76,y,108,44,0,q*.59)
 }else if(id<4&&id!==2){
  const side=st.variant===2?-1:1
  stamp(c,img,arcing[id],64+29*v,-91-side*33*(1-u*2),120+47*v,(145+85*v)*side,side*(u-.53)*1.72,.86*v)
 }else if(id>=4&&id<9){
  stamp(c,img,[48,156,59][id-6],x-76,y,169+73*v,58+8*v,Math.atan2(y-b.grip.y,x-b.grip.x),v*.91)
 }else if(id>=9){
  stamp(c,img,[9,10,11][id-9],x,y,55+38*v,55+38*v,p*1.3,.9*k)
  c.save();c.translate(x,y);glints(c,img,p,51,8,id,true);c.restore()
 }
 stamp(c,img,159,x,y,19+47*v,20+39*v,p*.74,.9*k,true)
}

// 飞刃用逐帧绘制的宽度、断口和余焰，刃心沿骨骼求出的剑尖轨迹移动。
// [outer plume, secondary filament, torn edge, leading flare]
const ink=[
 [1,0,0,1],[3,0,0,2],[6,1,0,3],[11,2,1,5],[15,3,1,7],
 [18,5,2,10],[20,6,2,13],[21,7,4,12],[18,6,6,10],[15,5,8,8],
 [12,4,8,7],[9,3,9,5],[7,2,12,4],[4,1,15,3],[2,0,18,1],[0,0,22,0]
]
const sweeps:Record<string,[number,number,number,number]>={
 cross:[.286,.422,.579,1],rise:[.296,.46,.602,.88],crush:[.303,.422,.64,1.28],
 skill1:[.286,.382,.57,1.35],skill3:[.248,.41,.56,1.04],skill4:[.303,.38,.52,1.19],skill5:[.302,.382,.54,1.47]
}
type Vertex={x:number,y:number}
const clamp01=(x:number)=>Math.min(1,Math.max(0,x))
const sweepPoint=(j:Vertex,g:Vertex,w:number)=>({x:j.x+(g.x-j.x)*w*.00932,y:j.y+(g.y-j.y)*w*.00932})
export function bladeInk(c:C,st:Pose,b:Blade|Skeleton,img:Art,path?:TipPath){
 const clip=redClip(st),s=sweeps[clip],p=st.phase
 if(!s||p<s[0]||p>=s[2])return
 const [from,to,off,scale]=s,head=Math.min(p,to)
 const age=clamp01((p-to)/(off-to)),load=clamp01((p-from)/(to-from))
 const frame=Math.min(15,Math.floor(7*load+9*age))
 const [w,line,notch,flare]=ink[frame]
 if(!w)return
 const tail=from+(head-from)*(.32*load+.68*age*age)
 const nodes:{tip:Vertex,grip:Vertex}[]=[]
 // Sample in phase space. Seeking and slowed playback produce the same slash.
 for(let i=0;i<=12;i++){
   const phase=tail+(head-tail)*i/12
   const rig=i===12&&p===head?b:path?path(phase):solve(2,{...st,phase})
   nodes.push({tip:rig.tip,grip:rig.grip})
 }
 const point=(i:number,d:number)=>sweepPoint(nodes[i].tip,nodes[i].grip,d*scale)
 function ribbon(offset:number,width:number,col:string|CanvasGradient,start:number,end:number,ragged=false){
   c.beginPath()
   for(let j=start;j<=end;j++){
     const a=point(j,offset)
     if(j===start)c.moveTo(a.x,a.y)
     else if(j===end)c.lineTo(a.x,a.y)
     else{
       const q=point(j+1,offset)
       c.quadraticCurveTo(a.x,a.y,(a.x+q.x)*.5,(a.y+q.y)*.5)
     }
   }
   for(let j=end;j>=start;j--){
     const f=(j-start)/(end-start),tear=ragged&&j%3===1?notch:0
     const a=point(j,offset+width*Math.sin(f*2.58)*(.54+.58*f)-tear*f*.54)
     c.lineTo(a.x,a.y)
   }
   c.closePath();c.fillStyle=col;c.fill()
 }
 c.save();c.globalAlpha*=Math.min(1,load*4)*(1-age*age)
 const molten=clip==='skill5'||clip==='skill1'
 const {tip:first}=nodes[0],{tip:last}=nodes[12]
 const ember=c.createLinearGradient(first.x,first.y,last.x,last.y)
 ember.addColorStop(0,'#83051a00');ember.addColorStop(.33,'#d6051981')
 ember.addColorStop(.64,molten?'#f63911c9':'#93061cbb');ember.addColorStop(1,'#ff931ea6')
 ribbon(-6,w*2.1,ember,0,12,true)
 ribbon(-4,w*1.44,ember,2,12,true)
 ribbon(-2,w,molten?'#ff7b19':'#fc3824',0,12,true)
 ribbon(-3,w*.49,'#ffb540',1,12)
 for(let j=1;j<6;j++){
    const d=1.9*j+2*Math.sin(frame*.61+j)
    ribbon(d,1.4,j%2?'#ffdf79ce':'#ec302795',j,j+6)
 }
 ribbon(-2.7,w*.21,'#fffaad',3,12)
 if(line>0){
   ribbon(-6-age*8,line*.61,'#ff7131',2,10)
   ribbon(9+notch,line*.85,'#fff096',5,12)
   ribbon(19+notch,line*.43,'#ff5938',2,9)
 }
 for(let i=1;i<=6;i++){
   const a=point(i*2,(i%3-1)*5-age*(i+1)*4)
   const r=(1-age)*(.9+Math.sin(17*i)*.55)
   c.fillStyle=i%2?'#ff8623':'#ffe295'
   c.beginPath();c.moveTo(a.x-r,a.y);c.lineTo(a.x+r*3,a.y-r*2);c.lineTo(a.x+r,a.y+r);c.fill()
 }
 const hot=nodes[12].tip
 stamp(c,img,149,hot.x,hot.y,flare*6,flare*4,p*2,.45*load,true)
 stamp(c,img,159,hot.x,hot.y,flare*4,flare*3,.24,.88,true)
 c.restore()
}

// Painted forked pennants behind the shoulder and helmet. Independent contour
// keys let the hem curl over after the breastplate has already stopped.
const pennant=[
 [-21,4,-36,24,-56,36,-37,33],[-22,3,-36,19,-59,37,-39,31],
 [-24,1,-38,14,-61,34,-41,26],[-26,-1,-41,11,-64,30,-43,20],
 [-28,-5,-42,12,-66,25,-45,20],[-29,-8,-43,13,-67,19,-45,22],
 [-31,-9,-47,14,-69,12,-49,23],[-30,-7,-48,18,-68,9,-51,25],
 [-28,-4,-48,22,-66,11,-52,28],[-25,-1,-45,25,-63,17,-49,29],
 [-23,1,-40,27,-61,24,-46,32],[-22,3,-37,26,-59,31,-41,33]
]
export function streamers(c:C,st:Pose,b:Skeleton){
 const clock=st.action==='idle'?st.time/2.4:st.action==='run'?(st.stride??st.phase):st.time*1.27
 const flap=(x:number,y:number,r:number,k:number,n:number)=>{
   const mix=clock*12-Math.floor(clock*12)
   const [x1,y1,x2,y2,x3,y3,x4,y4]=pennant[n].map((v,i)=>v+(pennant[(n+1)%12][i]-v)*mix)
   c.save();c.translate(x,y);c.rotate(r);c.scale(k,k*.78)
   const g=c.createLinearGradient(0,0,-55,20)
   g.addColorStop(0,'#25071c');g.addColorStop(.29,'#7c081e');g.addColorStop(.43,'#bc1522')
   g.addColorStop(.62,'#4d0a20');g.addColorStop(.75,'#8b1023');g.addColorStop(.89,'#5d0b18');g.addColorStop(1,'#ac101c')
   c.fillStyle=g;c.beginPath();c.moveTo(0,-3);c.bezierCurveTo(x1,y1-6,x2,y2-4,x3,y3)
   c.lineTo(x3+9,y3+2);c.lineTo(x3+2,y3+7);c.quadraticCurveTo(x4,y4+3,-19,10);c.lineTo(0,6);c.fill()
   c.beginPath();c.moveTo(0,-2);c.bezierCurveTo(x1,y1-5,x2,y2-3,x3,y3)
   c.quadraticCurveTo(x2,y2,x1,y1+1);c.fillStyle='#df362c';c.fill()
   c.beginPath();c.moveTo(-4,3);c.bezierCurveTo(x1,y1+7,x2,y2-5,x3+6,y3+1)
   c.quadraticCurveTo(x2,y2+2,x1,y1+6);c.fillStyle='#3f001abe';c.fill()
   c.strokeStyle='#ed643a';c.lineWidth=.9;c.beginPath();c.moveTo(-8,5);c.quadraticCurveTo(x4,y4,x3+9,y3+2);c.stroke()
   c.restore()
 }
 const n=(Math.floor(clock*12)%12+12)%12
 flap(b.cape.x,b.cape.y,b.cape.a-.09,1.16,(n+5)%12)
 flap(b.head.x-9,b.head.y-28,b.cape.a*.79+.16,.65,n)
}

