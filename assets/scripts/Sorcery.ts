import {Art, spellCast, stamp, glints, soften, arcing} from './Arcana'
import {archer,bowRelease,volleyRelease,Pose} from './Tracks'
import type {Skeleton} from './Skeleton'
type C=CanvasRenderingContext2D
const {sin,PI}=Math

// The attachment is solved in character space before the camera and facing flip.
// World-space impacts and persistent effects are composited separately in Paint.
export function enchant(c:C,id:number,st:Pose,b:Skeleton,front:boolean,img:Art){
 const bow=archer(id,st),{phase:p,time:t,action}=st,{x,y}=bow.active?b.grip:b.tip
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
 }else if(id<4){
  const side=st.variant===2?-1:1
  stamp(c,img,arcing[id],64+29*v,-91-side*33*(1-u*2),120+47*v,(145+85*v)*side,side*(u-.53)*1.72,.86*v)
 }else if(id<9){
  stamp(c,img,[48,156,59][id-6],x-76,y,169+73*v,58+8*v,Math.atan2(y-b.grip.y,x-b.grip.x),v*.91)
 }else{
  stamp(c,img,[9,10,11][id-9],x,y,55+38*v,55+38*v,p*1.3,.9*k)
  c.save();c.translate(x,y);glints(c,img,p,51,8,id,true);c.restore()
 }
 stamp(c,img,159,x,y,19+47*v,20+39*v,p*.74,.9*k,true)
}
