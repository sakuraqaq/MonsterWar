import {lionFrames} from './LionFrames'
import {redClip,redPhase,cleaveContact,artContact} from './Berserker'
import {Art,stamp,spellCast} from './Arcana'
import type {Pose} from './Tracks'

type C=CanvasRenderingContext2D
type Beat=[number,number,string?]
const clipNames:Record<string,string>={skill1:'quake',skill2:'rage',skill3:'scythe',skill4:'execute',skill5:'rupture'}
// Timing refers to the battle action clock. Frame numbers are one-based.
// Reuse complete transition drawings across actions. Never interpolate body parts.
export const beats:Record<string,Beat[]>={
 idle:[[0,1],[.13,2],[.24,3],[.36,2],[.47,4],[.6,5],[.73,6],[.86,5]],
 run:[[0,1],[.16,2],[.33,3],[.5,4],[.66,5],[.83,6]],
 jump:[[0,1],[.054,2],[.17,3],[.35,4],[.64,3],[.76,5],[.958,6]],
 cross:[[0,6],[.084,1],[.19,2],[.306,3],[cleaveContact-.018,4],[.522,5],[.714,6],[.89,2,'idle']],
 rise:[[0,6,'cross'],[.08,1],[.18,2],[.31,3],[cleaveContact-.012,4],[.51,5],[.7,6],[.87,3,'cross'],[.95,1,'idle']],
 crush:[[0,6,'rise'],[.09,1],[.19,2],[.294,3],[.348,4],[cleaveContact,5],[.68,6],[.895,2,'idle']],
 quake:[[0,2,'idle'],[.066,1],[.17,2],[.28,3],[.321,4,'crush'],[artContact,4],[.458,5],[.71,6],[.848,6,'cross'],[.94,1,'idle']],
 rage:[[0,1,'idle'],[.073,1],[.17,2],[.298,3],[artContact,4],[.58,5],[.683,4],[.77,5],[.883,6],[.967,1,'idle']],
 scythe:[[0,1],[.142,2],[.264,3],[artContact,4],[.52,5],[.675,3,'cross'],[.787,6],[.92,1,'idle']],
 execute:[[0,1,'idle'],[.065,1],[.16,2],[.278,3],[artContact-.009,4],[.483,5],[.706,6],[.858,6,'cross'],[.946,2,'idle']],
 rupture:[[0,2,'idle'],[.053,1],[.122,2],[.244,3],[.308,4],[artContact,5],[.697,6],[.855,6,'cross'],[.939,1,'idle']]
}
export function lionPose(st:Pose){
 const raw=redClip(st),clip=clipNames[raw]||raw,phase=Math.max(0,Math.min(1,redPhase(st)))
 const track=beats[clip]||beats.idle
 let k=track.length-1
 while(k>0&&track[k][0]>phase)k--
 const [,frame,source]=track[k]
 const sheet=lionFrames[source||clip]||lionFrames.idle
 return {clip,phase,page:sheet.page,cell:sheet.frames[frame-1]}
}
const unit=(v:number)=>Math.max(0,Math.min(1,v))
const {sin,cos,PI}=Math

// Each crescent is a pair of tangent circular sweeps. Both edges meet in a
// sharp tip. The vanishing end retracts while the strike holds on contact.
function cleave(c:C,name:string,p:number,tipX:number,tipY:number){
 const up=name==='rise',quick=up||name==='cross'||name==='crush'
 const impact=quick?cleaveContact:artContact
 const u=(p-impact)/(quick?.207:name==='rupture'?.145:.176)
 if(u<-.08||u>=1)return
 const t=unit(u),a=1-t,finisher=name==='rupture'
 const blood=name==='execute'||name==='scythe'
 const cx=10,cy=-77
 const dx=tipX-cx,dy=tipY-cy,r=Math.hypot(dx,dy)
 if(r<68)return
 const angle=Math.atan2(dy,dx)
 const span=(quick?1.24:finisher?1.98:blood?1.41:1.75)*(1-t*.76)
 const width=(quick?10:blood?13:finisher?20:15)*a
 c.save()
 c.translate(cx,cy);c.rotate(angle);if(up)c.scale(1,-1)
 c.globalAlpha*=a*(1-t*t)
 const hot=blood?'#ff4338':'#ff991e',edge=blood?'#ffd6a0':'#fff6be'
 // The outer edge is an arc. The inner edge tapers around the same centre.
 const slice=(offset:number,w:number,begin:number,end:number,color:string|CanvasGradient)=>{
   const outer=r+offset,first=-span*begin,last=-span*end
   c.beginPath();c.arc(0,0,outer,first,last)
   const steps=16
   for(let i=1;i<=steps;i++){
    const v=i/steps,h=last+(first-last)*v
    const radius=outer-w*sin(PI*Math.pow(v,.76))
    c.lineTo(cos(h)*radius,sin(h)*radius)
   }
   c.closePath();c.fillStyle=color;c.fill()
 }
 const grad=c.createLinearGradient(r*cos(span),-r*sin(span),r,0)
 grad.addColorStop(0,'#73001c00');grad.addColorStop(.46,'#b50927ab')
 grad.addColorStop(.82,blood?'#fc1537ce':'#ff4415cd');grad.addColorStop(1,'#ff6b2594')
 slice(1,width*1.6,1,0,grad)
 slice(0,width*.73,.866,0,hot)
 slice(-.22,width*.24,.709,0,edge)
 slice(2.4+5*t,1.1*a,.92,.28,blood?'#ff5358':'#ffb44f')
 slice(-width*1.2,1.64*a,.68,.12,blood?'#ff354e':'#ff6921')
 for(let i=0;i<(finisher?19:10);i++){
   const z=(i*.618+.17)%1,h=-span*(.16+.81*z),size=(.65+.34*sin(i*23.7))*a
   const l=r+(i%3===0?-1:1)*(3+(i%4)*2+t*(17+9*sin(i*3)))
   c.save();c.translate(cos(h)*l,sin(h)*l+31*t*t);c.rotate(h+.21*sin(i*5))
   c.fillStyle=i%3===0?edge:hot
   c.beginPath();c.moveTo(0,-7*size);c.lineTo(1.2*size,0);c.lineTo(0,3*size);c.lineTo(-1.2*size,0);c.fill()
   c.restore()
 }
 c.restore()
}

export function lion(c:C,art:Art,st:Pose){
 const {clip,phase:p,page,cell}=lionPose(st)
 const [u,v,w,h,x,y,z,eyeX,eyeY,tipX,tipY]=cell
 const fx=st.fx!==false
 const rise=clip==='rupture'?29*sin(PI*unit((p-.085)/.257)):0
 c.save()
 if(rise>0)c.translate(0,-rise)
 if(fx){
    if(clip==='rage'||clip==='scythe')spellCast(c,art,clip==='rage'?11:12,p,false,tipX,tipY,artContact)
    if(clip==='cross'||clip==='rise'||clip==='crush'||clip==='quake'||clip==='execute'||clip==='rupture')
        cleave(c,clip,p,tipX,tipY)
 }
 c.drawImage(art[page],u,v,w,h,x*z,y*z,w*z,h*z)
 if(fx&&clip==='scythe')spellCast(c,art,12,p,true,tipX,tipY,artContact)
 if(fx&&clip==='rage')stamp(c,art,153,0,-4,171,43,0,sin(p*PI)*.8)
 // The highlights are drawn into the helmet. Keep the secondary glow small
 // so the black slit between the two red eyes remains legible.
 const pulse=.64+.1*sin(st.time*4)+(clip==='rage'?.25:0)
 const g=c.createRadialGradient(eyeX,eyeY,0,eyeX,eyeY,7)
 g.addColorStop(0,'#ff4032');g.addColorStop(.32,'#ff001ac4');g.addColorStop(1,'#ff001400')
 c.globalCompositeOperation='screen';c.globalAlpha*=pulse
 c.fillStyle=g;c.fillRect(eyeX-7,eyeY-7,14,14)
 c.restore()
}
