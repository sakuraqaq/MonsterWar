import {slots} from './Skins'
import {solve,PoseMixer,debugPose,Joint,weaponData,redSword} from './Skeleton'
import {archer,Pose,rigs,heroScale} from './Tracks'
import {heroes} from './Content'
import {stamp} from './Arcana'
import {enchant,streamers} from './Sorcery'
type C=CanvasRenderingContext2D
// [width, height, attachment origin in head atlas, torso width/height, cape width/height, limb thickness]
export const dress=[
 [27,45,.47,.88,47,69,78,101,1],
 [38,46,.55,.9,48,72,78,98,1],
 [47,49,.68,.83,53,73,92,103,1.1],
 [35,49,.5,.87,49,72,86,105,1.03],
 [44,40,.68,.91,41,68,81,100,.86],
 [34,45,.62,.63,37,67,70,96,.77],
 [50,48,.69,.86,46,72,80,97,.95],
 [36,49,.49,.86,48,69,86,108,1.01],
 [40,47,.61,.63,41,66,84,105,.82],
 [65,57,.58,.91,46,78,82,105,.88],
 [42,46,.57,.68,42,72,85,104,.81],
 [68,64,.61,.79,62,72,80,94,.82]
]
export function puppet(c:C,img:Record<string,HTMLImageElement>,id:number,state:Pose & {portrait?:boolean},mixer?:PoseMixer) {
 const raw=solve(id,state),s=mixer?mixer.mix(raw,state,id):raw,im=img['rig'+Math.floor(id/4)],kit=slots[id],k=rigs[id],tint=heroes[id].tint
 const [hw,hh,hx,hy,bw,bh,cw,ch,weight]=dress[id],time=state.time
 const [len,gy,gx,ww]=weaponData(id),p=state.phase
 const part=(n:number,x:number,y:number,angle:number,w:number,h:number,anchorX=.5,anchorY=0)=>{
  const [sx,sy,sw,sh]=kit[n]
  c.save();c.translate(x,y);c.rotate(angle)
  if(n===9&&k==='bow'){
   const x=-w*anchorX,y=-h*anchorY,f=id===4?.125:.095
   c.beginPath();c.rect(x,y,w,h*f);c.rect(x+w*.17,y+h*f-.2,w*.83,h*(1-2*f)+.4);c.rect(x,y+h*(1-f),w,h*f);c.clip()
  }
  c.drawImage(im,sx,sy,sw,sh,-w*anchorX,-h*anchorY,w,h)
  c.restore()
 }
 function limb(index:number,j:Joint,end:Joint,width:number,start:number,extra:number,off=.5){
  const dx=end.x-j.x,dy=end.y-j.y
  part(index,j.x,j.y,Math.atan2(-dx,dy),width,Math.hypot(dx,dy)+start+extra,off,start/(Math.hypot(dx,dy)+start+extra))
 }
 const leg=(which:string)=>{
  const hip=s['hip'+which],joint=s['knee'+which],ankle=s['ankle'+which]
  // Align the drawn kneecap centre with the hinge, accounting for asymmetric armour.
  const straight=Math.max(0,1-Math.abs(Math.atan2(ankle.x-joint.x,ankle.y-joint.y)-Math.atan2(joint.x-hip.x,joint.y-hip.y))*.94)
  const bias=[1.7,1.4,.75,1.35,1.2,1.65,1.5,1.23,1.65,.84,1.75,.92][id]
  const knee={...joint,x:joint.x-straight*bias}
  limb(6,hip,knee,id===5?25:20.3*weight,6,[5,5,5,5,5,1.4,5,5,3,5,3,3][id],id===5?.725:.5)
  part(8,ankle.x,ankle.y,ankle.a,24*weight,16.5,.28,.51)
  limb(7,knee,ankle,(id===5?17.3:16.7)*weight,7.25,3.1)
 }
 const arm=(which:string)=>{
  const joint=s['shoulder'+which],elbow=s['elbow'+which],wrist=s['wrist'+which]
  limb(4,elbow,wrist,(id===5?19:14.6)*weight,5,id===2?2:4)
  limb(3,joint,elbow,(id===3||id===0?28:22)*weight,12,5)
 }
 const glove=(which:string)=>{
  const j=s['fist'+which]
  if(id===2){
    // The top 30% is the cuff. Keep the knuckle centre on the wrap.
    const [x,y,w,h]=kit[5]
    c.save();c.translate(j.x,j.y);c.rotate(j.a)
    c.drawImage(im,x,y,w,h,-6.95,-10.35,13.9,16.2)
    c.restore()
  }else part(5,j.x,j.y,j.a-.14,14.6*weight,16*weight,.54,.55)
 }
 const weapon=()=>{
  if(id===2){
   // Preserve the guard and the ruby pommel. Only the leather wrap is longer.
   const [x,y,w,h]=kit[9],{blade,first,wrap,pommel}=redSword
   c.save();c.translate(s.grip.x,s.grip.y);c.rotate(s.grip.a)
   c.drawImage(im,x,y,w,610,-ww*gx,-first-blade,ww,blade+.32)
   c.drawImage(im,x,y+610,w,155,-ww*gx,-first,ww,wrap+.32)
   c.drawImage(im,x,y+765,w,h-765,-ww*gx,wrap-first,ww,pommel)
   c.restore()
  }else part(9,s.grip.x,s.grip.y,s.grip.a,ww,len,gx,gy)
  if(k==='bow'){
   const aim=archer(id,state),u=s.limbUpper,v=s.limbLower,r=s.nock
   c.save();c.strokeStyle=aim.active?'#fffce5':'#d7e7ff9a';c.lineWidth=aim.active?.81:.5
   c.shadowColor=tint;c.shadowBlur=aim.active?3:0
   c.beginPath();c.moveTo(u.x,u.y);c.lineTo(r.x,r.y);c.lineTo(v.x,v.y);c.stroke()
   if(aim.held && p>.08){
    c.translate(r.x,r.y);c.rotate(r.a);c.globalAlpha*=Math.min(1,(p-.08)*11)
    stamp(c,img,id===4?37:42,40,0,103,32)
   }
   c.restore()
  }
 }
 // Portraits have their own crop. The full figure, gear, attached FX and
 // debug bones use a single root transform, even during cross-fades.
 const scale=state.portrait?1:heroScale[id]
 c.save()
 c.scale(scale,scale)
 if(state.fx!==false)enchant(c,id,state,s,false,img)
 if(state.sprite!==false){
  if(id===2&&!state.portrait)streamers(c,state,s)
  // Deform the cape around the skinned centreline, sharing section edges.
  const [u,v,w,h]=kit[2]
  const cloth=[s.cape,s.fold1,s.fold2,s.fold3,s.hem]
  for(let n=0;n<24;n++){
   const seg=Math.floor(n/6),j=cloth[seg],q=cloth[seg+1],f=(n%6)/6
   const a=j.a+(q.a-j.a)*f, x=j.x+(q.x-j.x)*f,y=j.y+(q.y-j.y)*f
   c.save();c.translate(s.cape.x+(x-s.cape.x)*ch/94,s.cape.y+(y-s.cape.y)*ch/94);c.rotate(a)
   c.drawImage(im,u,v+h*n/24,w,h/24,-cw*.92+n/24*49*ch/94,-ch*.083,cw,ch/24+.97)
   c.restore()
  }
  c.save();c.globalAlpha*=state.action==='run'?.86:1;leg('L');arm('L');c.restore()
  leg('R')
  part(1,s.neck.x,s.neck.y,s.chest.a,bw,bh,.51,.07)
  // Scale around the neck socket so helmets and hair follow the same rig.
  const headScale=[.85,.85,.84,.85,.86,.88,.85,.85,.88,.84,.87,.84][id]
  part(0,s.head.x,s.head.y,s.head.a,hw*headScale,hh*headScale,hx,hy)
  if(k==='bow'){weapon();glove('L')}
  if(k==='staff')glove('L')
  arm('R')
  if(k!=='bow')weapon()
  if(k!=='staff'&&k!=='bow')glove('L')
  glove('R')
 }
 if(state.fx!==false)enchant(c,id,state,s,true,img)
 if(state.skeleton)debugPose(c,s)
 c.restore()
 return s
}
